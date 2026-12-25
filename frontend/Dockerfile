# Start from the official Node.js 22.20.0 image's slim variant to keep the image smaller.
FROM node:22.20.0-slim

# Set the working directory inside the container; later commands run from here.
WORKDIR /app

# Copy the package manifests first so Docker can reuse the dependency-install layer
# when application source files change but the dependencies stay the same.
COPY package.json package-lock.json ./

# Install the exact dependency versions recorded in package-lock.json.
# `npm ci` is intended for clean, repeatable installs and expects the lockfile.
RUN npm ci

# Copy the rest of the frontend project files into the container's /app directory.
COPY . .

# Document that the frontend development server listens on port 5173 in the container.
# This does not publish the port by itself; `docker run -p` or Compose does that.
EXPOSE 5173

# Start the frontend development server, listen on all container network interfaces,
# and use port 5173. `--strictPort` makes the server fail if that port is unavailable
# instead of silently switching to another port.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]
