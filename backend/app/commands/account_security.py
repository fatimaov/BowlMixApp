import click

from app.services.account_security_service import activate_rollout, cleanup


@click.command("activate-account-verification")
@click.confirmation_option(prompt="Activate email verification and start the rollout?")
def activate_command():
    click.echo(f"Launch timestamp: {activate_rollout().isoformat()}")


@click.command("cleanup-account-security")
def cleanup_command():
    cleanup()
    click.echo("Account security cleanup completed.")


def register_account_security_commands(app):
    app.cli.add_command(activate_command)
    app.cli.add_command(cleanup_command)
