from app.commands.demo import register_demo_commands
from app.commands.seed import register_seed_commands


def register_commands(app):
    register_seed_commands(app)
    register_demo_commands(app)
