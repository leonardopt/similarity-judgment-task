from PIL import Image
import os


# Example usage
source_directory = 'assets/img_training'
size=(512, 512)

# Iterate over all files in the source directory
for filename in os.listdir(source_directory):
    if filename.lower().endswith(('.png', '.jpg', '.jpeg', '.bmp', '.gif')):
        # Construct the full file path
        file_path = os.path.join(source_directory, filename)
        
        # Open the image
        with Image.open(file_path) as img:
            # Resize the image
            img_resized = img.resize(size, Image.Resampling.LANCZOS)
            
            # Construct the path for the resized image
            resized_path = os.path.join(source_directory, filename)
            
            # Save the resized image
            img_resized.save(resized_path)

