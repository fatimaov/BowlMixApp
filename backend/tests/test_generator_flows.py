import os
import unittest
from unittest.mock import patch

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/test")

from flask_jwt_extended import create_access_token

from app import create_app
from app.commands.demo import seed_demo_bowls
from app.config import Config, db
from app.models import Ingredient, IngredientCategory, User


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "isolated-test-key-for-generator-tests-only"
    RATELIMIT_ENABLED = False


class GeneratorFlowTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(TestConfig)
        self.context = self.app.app_context()
        self.context.push()
        db.create_all()
        user = User(username="tester", email="test@example.com", password_hash="unused")
        db.session.add(user)
        self.ids = {}
        for order, slug in enumerate(("bases", "proteins", "vegetables", "toppings", "crunch", "sauces", "extras"), 1):
            category = IngredientCategory(name=slug.title(), slug=slug, color_key=f"--cat-{slug}",
                                          shape_family="blobs", sort_order=order)
            ingredient = Ingredient(name=f"Test {slug}", category=category, visual_pattern="solid")
            db.session.add(ingredient)
            db.session.flush()
            self.ids[slug] = ingredient.id
        db.session.commit()
        self.headers = {"Authorization": f"Bearer {create_access_token(identity=str(user.id))}"}
        self.client = self.app.test_client()
        self.names = patch("app.services.bowl_name_service.generate_ai_bowl_name", return_value={"success": False})
        self.names.start()

    def tearDown(self):
        self.names.stop()
        db.session.remove()
        db.drop_all()
        self.context.pop()

    def post(self, path, payload):
        return self.client.post(path, json=payload, headers=self.headers)

    def test_build_and_save_snapshot_lifecycle(self):
        selected = [self.ids[key] for key in ("bases", "proteins", "vegetables")]
        response = self.post("/api/bowls/build", {"selected_ingredient_ids": selected})
        self.assertEqual(response.status_code, 200)
        bowl = response.json["data"]["bowl"]
        composition = {key: [item["id"] for item in items] for key, items in bowl["ingredients"].items()}
        saved = self.post("/api/saved-bowls", {"ai_generated_name": bowl["name"], "ingredients": composition})
        self.assertEqual(saved.status_code, 201)
        bowl_id = saved.json["data"]["saved_bowl"]["id"]
        renamed = self.client.patch(f"/api/saved-bowls/{bowl_id}", json={"custom_name": "Test name"}, headers=self.headers)
        self.assertEqual(renamed.json["data"]["saved_bowl"]["name"], "Test name")
        unavailable = self.client.patch(f"/api/ingredients/{selected[0]}/availability", json={"is_available": False}, headers=self.headers)
        self.assertEqual(unavailable.status_code, 200)
        self.assertEqual(self.post("/api/bowls/build", {"selected_ingredient_ids": selected}).status_code, 400)
        listing = self.client.get("/api/saved-bowls", headers=self.headers).json["data"]["saved_bowls"]
        self.assertEqual(listing[0]["name"], "Test name")
        self.assertTrue(listing[0]["ingredients"])
        removed = self.client.patch(f"/api/saved-bowls/{bowl_id}", json={"deleted_at": True}, headers=self.headers)
        self.assertEqual(removed.status_code, 200)
        self.assertEqual(self.client.get("/api/saved-bowls", headers=self.headers).json["data"]["saved_bowls"], [])

    def test_generation_respects_locks_and_exclusions(self):
        locked = self.ids["bases"]
        excluded = self.ids["extras"]
        response = self.post("/api/bowls/generate", {"locked_ingredient_ids": [locked], "excluded_ingredient_ids": [excluded]})
        self.assertEqual(response.status_code, 200)
        bowls = response.json["data"]["bowls"]
        self.assertEqual(len(bowls), 3)
        for bowl in bowls:
            ids = {item["id"] for items in bowl["ingredients"].values() for item in items}
            self.assertIn(locked, ids)
            self.assertNotIn(excluded, ids)
        conflict = self.post("/api/bowls/generate", {"locked_ingredient_ids": [locked], "excluded_ingredient_ids": [locked]})
        self.assertEqual(conflict.status_code, 400)
        too_many = self.post("/api/bowls/generate", {"locked_ingredient_ids": list(self.ids.values())[:4]})
        self.assertEqual(too_many.status_code, 400)

    def test_demo_seed_generates_three_saved_bowls_once(self):
        from app.services.saved_bowl_service import get_saved_bowls

        demo = User(username="BowlMixDemo", email="demo@email.com", password_hash="unused")
        db.session.add(demo)
        db.session.commit()
        self.assertEqual(seed_demo_bowls(), 3)
        bowls = get_saved_bowls(demo.id)
        self.assertEqual(len(bowls), 3)
        self.assertTrue(all(bowl["ingredients"] for bowl in bowls))
        with self.assertRaises(ValueError):
            seed_demo_bowls()
        result = self.app.test_cli_runner().invoke(args=["seed-demo-bowls"])
        self.assertNotEqual(result.exit_code, 0)
        self.assertIn("Demo bowls already exist", result.output)

    def test_required_category_cannot_be_excluded(self):
        response = self.post("/api/bowls/generate", {"excluded_ingredient_ids": [self.ids["bases"]]})
        self.assertEqual(response.status_code, 400)

    def test_authentication_and_profile(self):
        credentials = {"email": "new@example.com", "password": "test-password-123"}
        registered = self.client.post("/api/auth/register", json={**credentials, "username": "newuser"})
        self.assertEqual(registered.status_code, 201)
        login = self.client.post("/api/auth/login", json=credentials)
        self.assertEqual(login.status_code, 200)
        headers = {"Authorization": f"Bearer {login.json['data']['access_token']}"}
        updated = self.client.patch("/api/auth/me", json={"username": "updateduser"}, headers=headers)
        self.assertEqual(updated.json["data"]["user"]["username"], "updateduser")
        invalid = self.client.post("/api/auth/login", json={**credentials, "password": "wrong-password"})
        self.assertEqual(invalid.status_code, 400)

    def test_custom_ingredient_lifecycle(self):
        category_id = db.session.get(Ingredient, self.ids["bases"]).category_id
        created = self.post("/api/ingredients", {"name": "Millet", "category_id": category_id})
        self.assertEqual(created.status_code, 201)
        ingredient_id = created.json["data"]["ingredient"]["id"]
        renamed = self.client.patch(f"/api/ingredients/{ingredient_id}", json={"name": "Pearl millet"}, headers=self.headers)
        self.assertEqual(renamed.status_code, 200)
        deleted = self.client.patch(f"/api/ingredients/{ingredient_id}", json={"is_active": False}, headers=self.headers)
        self.assertEqual(deleted.status_code, 200)
        ingredients = self.client.get("/api/ingredients", headers=self.headers).json["data"]["ingredients"]
        self.assertNotIn(ingredient_id, [item["id"] for item in ingredients])

    def test_pairing_falls_back_when_provider_fails(self):
        category_id = db.session.get(Ingredient, self.ids["proteins"]).category_id
        with patch("app.services.pairing_suggestions_service.generate_ai_pairing_suggestions", side_effect=RuntimeError("offline")):
            response = self.post("/api/ai/pairing-suggestions", {
                "target_category_id": category_id, "selected_ingredient_ids": [self.ids["bases"]],
            })
        self.assertEqual(response.status_code, 200)
        suggestions = response.json["data"]["pairing_suggestions"]
        self.assertEqual(suggestions["suggestion_source"], "fallback")
        self.assertIn(self.ids["proteins"], [item["id"] for item in suggestions["suggestions"]])


if __name__ == "__main__":
    unittest.main()
