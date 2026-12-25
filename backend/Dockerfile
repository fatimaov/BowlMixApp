# Start from the official Python 3.13 image's slim variant to keep the image smaller.
FROM python:3.13-slim

# Set the working directory inside the container; later commands run from here.
WORKDIR /app

# Install Pipenv, which reads this project's Pipfile and lockfile to manage dependencies.
# --no-cache-dir avoids keeping pip's downloaded package cache in the image layers.
RUN pip install --no-cache-dir pipenv

# Copy dependency manifests first so Docker can reuse the dependency-install layer
# when application source files change but the dependencies stay the same.
COPY Pipfile Pipfile.lock ./

# Install the dependencies recorded in the lockfile for deployment/production use.
RUN pipenv install --deploy

# Copy the rest of the backend project files into the container's /app directory.
COPY . .

# Document that the application listens on port 5000 inside the container.
# This does not publish the port by itself; `docker run -p` or Compose does that.
EXPOSE 5000

# Default command when a container starts: run the project's `start` script
# inside the Pipenv environment. JSON/exec form passes arguments directly.
CMD ["pipenv", "run", "start"]
