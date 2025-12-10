document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('projectsContainer');

  const editBtn = document.getElementById('projectsEditBtn');
  const saveBtn = document.getElementById('projectsSaveBtn');
  const cancelBtn = document.getElementById('projectsCancelBtn');
  const actionButtons = document.getElementById('projectsActionButtons');

  let projects = [];
  let uploadingFileMap = {};
  let isEditMode = false;

  // Load projects and render DOM
  async function loadProjects() {
    const { data, error } = await supabaseClient
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      container.textContent = 'Failed to load projects.';
      console.error('Error loading projects:', error);
      return;
    }

    if (!data || data.length === 0) {
      container.textContent = 'No projects found.';
      return;
    }

    projects = data;
    container.innerHTML = '';

    for (const project of projects) {
      const { id, project_name, photoURL } = project;

      // Defensive: get public URL only if photoURL exists
      let imgSrc = '';
      if (photoURL) {
        const { data: urlData, error: urlError } = supabaseClient.storage.from('Media').getPublicUrl(photoURL);
        imgSrc = (!urlError && urlData) ? urlData.publicUrl : '';
      }

      const card = document.createElement('div');
      card.className = 'project-item';
      card.dataset.projectId = id;

      const photoWrapper = document.createElement('div');
      photoWrapper.className = 'photo-wrapper';

      const img = document.createElement('img');
      img.src = imgSrc || '';
      img.alt = project_name || 'Project Image';

      const overlay = document.createElement('div');
      overlay.className = 'project-overlay';
      overlay.textContent = isEditMode ? 'Update Photo' : project_name || '';

      const photoInput = document.createElement('input');
      photoInput.type = 'file';
      photoInput.accept = 'image/*';
      photoInput.style.display = 'none';

      photoWrapper.appendChild(img);
      photoWrapper.appendChild(overlay);
      photoWrapper.appendChild(photoInput);

      card.appendChild(photoWrapper);

      const inputsContainer = document.createElement('div');
      inputsContainer.className = 'project-inputs-container';
      inputsContainer.style.display = isEditMode ? 'block' : 'none';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'project-name-input';
      nameInput.value = project_name || '';
      nameInput.placeholder = 'Project Name';

      inputsContainer.appendChild(nameInput);
      card.appendChild(inputsContainer);
      container.appendChild(card);

      // Clicking photo opens file input dialog in edit mode
      photoWrapper.addEventListener('click', () => {
        if (isEditMode) photoInput.click();
      });

      // Preview selected image immediately
      photoInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          uploadingFileMap[id] = e.target.files[0];
          const reader = new FileReader();
          reader.onload = (evt) => { img.src = evt.target.result; };
          reader.readAsDataURL(uploadingFileMap[id]);
        }
      });
    }
  }

  // Show editable UI elements and allow editing
  async function enterEditMode() {
    isEditMode = true;
    actionButtons.style.display = 'flex';
    container.querySelectorAll('.project-overlay').forEach(o => o.textContent = 'Update Photo');
    container.querySelectorAll('.project-inputs-container').forEach(c => c.style.display = 'block');
    container.querySelectorAll('.photo-wrapper').forEach(w => w.style.cursor = 'pointer');
  }

  // Reset UI and reload data when edit cancelled
  async function exitEditMode() {
    isEditMode = false;
    actionButtons.style.display = 'none';
    uploadingFileMap = {};
    await loadProjects();
  }

  // Save all edits to Supabase (upload images and update DB)
  async function saveEdits() {
    for (const project of projects) {
      const id = project.id;
      const card = container.querySelector(`[data-project-id="${id}"]`);
      if (!card) continue;

      const nameInput = card.querySelector('.project-name-input');
      const newName = nameInput.value.trim();

      if (!newName) {
        alert('Project name cannot be empty.');
        return false;
      }

      let photoFileName = project.photoURL;
      const fileToUpload = uploadingFileMap[id];

      try {
        if (fileToUpload) {
          photoFileName = `${Date.now()}_${fileToUpload.name}`;
          const { error: uploadError } = await supabaseClient.storage.from('Media').upload(photoFileName, fileToUpload, { upsert: true });
          if (uploadError) {
            alert(`Photo upload failed for "${newName}": ${uploadError.message}`);
            return false;
          }
        }

        const { error: updateError } = await supabaseClient
          .from('projects')
          .update({ project_name: newName, photoURL: photoFileName })
          .eq('id', id);

        if (updateError) {
          alert(`Failed to update project "${newName}": ${updateError.message}`);
          return false;
        }
      } catch (error) {
        alert(`Unexpected error updating "${newName}": ${error.message}`);
        return false;
      }
    }
    alert('Projects updated successfully!');
    return true;
  }

  // Attach button event listeners
  editBtn.addEventListener('click', enterEditMode);
  saveBtn.addEventListener('click', async () => {
    if (await saveEdits()) await exitEditMode();
  });
  cancelBtn.addEventListener('click', exitEditMode);

  // Initial load of projects data
  await loadProjects();

  // Check if user is signed in and show edit button accordingly
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (user) {
    editBtn.style.display = 'block';
  }
});
