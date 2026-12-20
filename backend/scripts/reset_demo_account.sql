-- Restore the shared demo to its initial state. Fail closed if its identity changes.
BEGIN;

DO $$
DECLARE
    demo_id integer;
    seed record;
    target_category_id integer;
    target_ingredient_id integer;
BEGIN
    SELECT id INTO STRICT demo_id
    FROM users
    WHERE email = 'demo@email.com' AND username = 'BowlMixDemo'
      AND is_active = true AND deleted_at IS NULL
    FOR UPDATE;

    DELETE FROM saved_bowl_ingredients
    WHERE saved_bowl_id IN (SELECT id FROM saved_bowls WHERE user_id = demo_id);
    DELETE FROM saved_bowls WHERE user_id = demo_id;
    DELETE FROM user_ingredients WHERE user_id = demo_id;

    -- Preserve ingredient records that may be referenced by historical snapshots.
    UPDATE ingredients SET is_active = false
    WHERE creator_user_id = demo_id AND is_default = false;

    -- Restore three editable custom ingredients in each category.
    FOR seed IN
        SELECT * FROM (VALUES
            ('bases', 'couscous', 'dots'),
            ('bases', 'farro', 'stripes'),
            ('bases', 'barley', 'solid'),
            ('proteins', 'tempeh', 'grid'),
            ('proteins', 'grilled halloumi', 'stripes'),
            ('proteins', 'turkey', 'solid'),
            ('vegetables', 'roasted zucchini', 'split'),
            ('vegetables', 'red bell pepper', 'solid'),
            ('vegetables', 'baby spinach', 'dots'),
            ('toppings', 'feta cheese', 'solid'),
            ('toppings', 'toasted almonds', 'stripes'),
            ('toppings', 'pomegranate seeds', 'dots'),
            ('crunch', 'rice crackers', 'grid'),
            ('crunch', 'crispy shallots', 'speckled'),
            ('crunch', 'crushed pistachios', 'dots'),
            ('sauces', 'lemon yogurt', 'solid'),
            ('sauces', 'miso dressing', 'split'),
            ('sauces', 'roasted garlic dressing', 'stripes'),
            ('extras', 'fresh basil', 'solid'),
            ('extras', 'pickled jalapenos', 'ring'),
            ('extras', 'microgreens', 'speckled')
        ) AS seeds(category_slug, name, visual_pattern)
    LOOP
        SELECT c.id INTO STRICT target_category_id
        FROM ingredient_categories c WHERE c.slug = seed.category_slug;

        IF EXISTS (
            SELECT 1 FROM ingredients i
            WHERE i.category_id = target_category_id AND i.is_default = true
              AND i.is_active = true AND lower(i.name) = lower(seed.name)
        ) THEN
            RAISE EXCEPTION 'Demo ingredient conflicts with a default: %', seed.name;
        END IF;

        SELECT i.id INTO target_ingredient_id FROM ingredients i
        WHERE i.creator_user_id = demo_id AND i.is_default = false
          AND i.category_id = target_category_id AND lower(i.name) = lower(seed.name)
        ORDER BY i.id DESC LIMIT 1;

        IF target_ingredient_id IS NULL THEN
            INSERT INTO ingredients (name, category_id, visual_pattern, is_default, creator_user_id, is_active)
            VALUES (seed.name, target_category_id, seed.visual_pattern, false, demo_id, true)
            RETURNING id INTO target_ingredient_id;
        ELSE
            UPDATE ingredients SET name = seed.name, visual_pattern = seed.visual_pattern, is_active = true
            WHERE id = target_ingredient_id;
        END IF;

        INSERT INTO user_ingredients (user_id, ingredient_id, is_available)
        VALUES (demo_id, target_ingredient_id, true);
    END LOOP;
END;
$$;

COMMIT;
