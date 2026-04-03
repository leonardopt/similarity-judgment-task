import os

# Directory containing the training images — update this path before running
directory = 'assets/img_training/'

# Get a list of all files in the directory
files = os.listdir(directory)

# Filter out the files that match the pattern 'img-interpol-XXX.png'
interpol_files = [f for f in files if f.startswith('img') and f.endswith('.png')]

# Sort the files to ensure they are in the correct order
interpol_files.sort()

# log info
log_file_name = 'rename_log.txt'

# Prepare the content for the log file
log_content = []


for i, filename in enumerate(interpol_files):
    new_name = f'img-training-{i:02}.png'
    os.rename(os.path.join(directory, filename), os.path.join(directory, new_name))
    # Log the name changes
    log_entry = f'{filename} -> {new_name}\n'
    log_content.append(log_entry)
    print(log_entry, end='')  # Print log entry to simulate the rename operation

with open(os.path.join(directory, log_file_name), 'w') as log_file:
    log_file.writelines(log_content)

