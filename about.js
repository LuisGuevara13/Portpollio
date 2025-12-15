const supabaseUrl = 'https://lbrsokatcinihnbhbjdx.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxicnNva2F0Y2luaWhuYmhiamR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzODgwMDAsImV4cCI6MjA4MDk2NDAwMH0.HjeEBH-TTN_ksTICCqJ5pQM6PuAVGZ7IaDpo4tM5V-I';

const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);

document.addEventListener('DOMContentLoaded', async () => {
    const photoElem = document.getElementById('aboutPhoto');
    const descElem = document.getElementById('aboutDescription');
    const editBtn = document.getElementById('aboutEditBtn');
    const saveBtn = document.getElementById('aboutSaveBtn');
    const cancelBtn = document.getElementById('aboutCancelBtn');
    const actionButtons = document.getElementById('aboutActionButtons');
    const photoWrapper = document.querySelector('.photo-wrapper');
    const aboutOverlay = document.querySelector('.about-overlay');
    const aboutInputsContainer = document.querySelector('.about-inputs-container');
    const aboutPhotoInput = document.getElementById('aboutPhotoInput');
    const aboutDescriptionInput = document.getElementById('aboutDescriptionInput');

    let originalData = {}; 
    let uploadingFile = null;

   
    async function loadAboutData() {
        try {
            const { data, error } = await supabaseClient
                .from('About Me')
                .select('id, photoURL, description')
                .limit(1)
                .single();

            if (error) {
                console.error('Supabase query error:', error);
                descElem.textContent = 'Failed to load About Me data.';
                return;
            }

            if (!data) {
                console.warn('No data found in About Me table.');
                descElem.textContent = 'No About Me data found.';
                return;
            }

            const { id, photoURL, description } = data;
            originalData = { id, photoURL, description };

            console.log('Fetched record:', data);
            descElem.textContent = description || '';

            if (!photoURL) {
                console.warn('photoURL is missing or empty.');
                photoElem.src = '';
                photoElem.alt = 'No photo available';
                return;
            }

            
            const { data: urlData, error: urlError } = supabaseClient
                .storage
                .from('Media')
                .getPublicUrl(photoURL);

            if (urlError || !urlData.publicUrl) {
                console.error('Error getting public URL for image:', urlError);
                photoElem.src = '';
                photoElem.alt = 'No photo available';
                return;
            }

            console.log('Image Public URL:', urlData.publicUrl);
            photoElem.src = urlData.publicUrl;
            photoElem.alt = 'About Me Photo';

        } catch (err) {
            console.error('Unexpected error:', err);
            descElem.textContent = 'Unexpected error loading About Me data.';
        }
    }

    
    function enterEditMode() {
        
        photoWrapper.style.display = 'none';
        descElem.style.display = 'none';
        
        aboutInputsContainer.style.display = 'flex';
        actionButtons.style.display = 'flex';
        editBtn.style.display = 'none';

        
        aboutDescriptionInput.value = descElem.textContent;

        
        aboutPhotoInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                uploadingFile = e.target.files[0];
                const reader = new FileReader();
                reader.onload = (evt) => { photoElem.src = evt.target.result; };
                reader.readAsDataURL(uploadingFile);
            }
        });
    }

    
    function exitEditMode() {
        
        photoWrapper.style.display = 'block';
        descElem.style.display = 'block';
        
        aboutInputsContainer.style.display = 'none';
        actionButtons.style.display = 'none';
        editBtn.style.display = 'inline-block';
        uploadingFile = null;
    }

   
    async function saveEdits() {
        const newDescription = aboutDescriptionInput.value.trim();

        if (!newDescription) {
            alert('Description cannot be empty.');
            return false;
        }

        let photoFileName = originalData.photoURL;
        if (uploadingFile) {
            photoFileName = `${Date.now()}_${uploadingFile.name}`;
            const { error: uploadError } = await supabaseClient.storage.from('Media').upload(photoFileName, uploadingFile, { upsert: true });
            if (uploadError) {
                alert(`Photo upload failed: ${uploadError.message}`);
                return false;
            }
        }

        const { error: updateError } = await supabaseClient
            .from('About Me')
            .update({ description: newDescription, photoURL: photoFileName })
            .eq('id', originalData.id);

        if (updateError) {
            alert(`Failed to update About Me: ${updateError.message}`);
            return false;
        }

        
        originalData.photoURL = photoFileName;
        originalData.description = newDescription;

        alert('About Me updated successfully!');
        return true;
    }

    
    editBtn.addEventListener('click', enterEditMode);
    saveBtn.addEventListener('click', async () => {
        if (await saveEdits()) {
            await loadAboutData(); 
            exitEditMode();
        }
    });
    cancelBtn.addEventListener('click', exitEditMode);

   
    await loadAboutData();

   
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (user) {
        editBtn.style.display = 'inline-block';
    }
});