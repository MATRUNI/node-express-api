set -e

if [ ! -f "Dockerfile" ]; then
    echo "Error: Dockerfile not found. Make sure you are running this script from the project root directory!"
    exit 1
fi


echo "Enter image name:"
read imageName

if [ "$imageName" = "" ]; then
    echo "Image name is required."
    exit 1
fi

echo "Enter docker env file name"
read dockerEnvFileName

if [ "$dockerEnvFileName" = "" ]; then
    echo "No docker env file name is given, proceeding with default .docker.env"
    dockerEnvFileName=".docker.env"
fi

if [ ! -f "$dockerEnvFileName" ]; then
    echo "Error: Environment file '$dockerEnvFileName' not found in the project root!"
    exit 1
fi

echo "Removing the previous container...."
docker rm -f "$imageName" || true

echo "Building new docker image...."
docker build -t "$imageName" .

echo "Starting new container...."
docker run -d --name "$imageName" -p 3000:3000 --env-file "$dockerEnvFileName" "$imageName"

echo "Done! Container is up and running."

echo "Following $imageName logs."
docker logs -f "$imageName"