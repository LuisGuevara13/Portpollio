const supabaseUrl = 'https://lbrsokatcinihnbhbjdx.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxicnNva2F0Y2luaWhuYmhiamR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzODgwMDAsImV4cCI6MjA4MDk2NDAwMH0.HjeEBH-TTN_ksTICCqJ5pQM6PuAVGZ7IaDpo4tM5V-I';

const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);

document.addEventListener('DOMContentLoaded', async () => {
    const photoElem = document.getElementById('aboutPhoto');
    let descElem = document.getElementById('aboutDescription'); // Changed from const to let
    const editBtn = document.getElementById('aboutEditBtn'); // Assumes you add this to HTML
    const saveBtn = document.getElementById('aboutSaveBtn'); // Assumes you add this to HTML
    const cancelBtn = document.getElementById('aboutCancelBtn'); // Assumes you add this to HTML
    const actionButtons = document.getElementById('aboutActionButtons'); // Assumes you add this to HTML

    let originalData = {}; // To store original data for cancel
    let isEditMode = false;
    let uploadingFile = null;

    // Load About Me data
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

            // Get public URL for photo from storage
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

    // Enter edit mode
    function enterEditMode() {
        isEditMode = true;
        actionButtons.style.display = 'flex';

        // Replace description with editable textarea
        const textarea = document.createElement('textarea');
        textarea.value = descElem.textContent;
        textarea.className = 'about-description-edit';
        descElem.replaceWith(textarea);
        descElem = textarea; // Update reference

        // Add file input for photo
        const photoInput = document.createElement('input');
        photoInput.type = 'file';
        photoInput.accept = 'image/*';
        photoInput.style.display = 'block';
        photoElem.insertAdjacentElement('afterend', photoInput);

        photoInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                uploadingFile = e.target.files[0];
                const reader = new FileReader();
                reader.onload = (evt) => { photoElem.src = evt.target.result; };
                reader.readAsDataURL(uploadingFile);
            }
        });
    }

    // Exit edit mode and reload
    async function exitEditMode() {
        isEditMode = false;
        actionButtons.style.display = 'none';
        uploadingFile = null;
        await loadAboutData(); // Reload to reset UI
    }

    // Save edits
    async function saveEdits() {
        const newDescription = descElem.value.trim();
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

        alert('About Me updated successfully!');
        return true;
    }

    // Attach event listeners
    editBtn.addEventListener('click', enterEditMode);
    saveBtn.addEventListener('click', async () => {
        if (await saveEdits()) await exitEditMode();
    });
    cancelBtn.addEventListener('click', exitEditMode);

    // Initial load
    await loadAboutData();

    // Check authentication and show edit button
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (user) {
        editBtn.style.display = 'block';
    }
});
