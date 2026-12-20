import click

from app.services.auth_service import DEMO_ACCOUNT_EMAIL, get_user_by_email, is_active_user
from app.services.generate_mode_service import generate_bowls_for_user
from app.services.saved_bowl_service import create_saved_bowl, get_saved_bowls


def seed_demo_bowls():
    user = get_user_by_email(DEMO_ACCOUNT_EMAIL)
    if user is None or user.username != "BowlMixDemo" or not is_active_user(user):
        raise ValueError("The active demo account was not found.")
    if get_saved_bowls(user.id):
        raise ValueError("Demo bowls already exist. Reset the demo before seeding.")

    bowls = generate_bowls_for_user(user.id, {})
    for bowl in bowls:
        create_saved_bowl(user.id, {
            "ai_generated_name": bowl["name"],
            "ingredients": bowl["ingredients"],
        })
    return len(bowls)


@click.command("seed-demo-bowls")
def seed_demo_bowls_command():
    try:
        count = seed_demo_bowls()
    except ValueError as error:
        raise click.ClickException(str(error)) from error
    click.echo(f"Saved {count} demo bowls.")


def register_demo_commands(app):
    app.cli.add_command(seed_demo_bowls_command)
