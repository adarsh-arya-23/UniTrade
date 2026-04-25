/**
 * dashboard.js
 * 
 * Logic to fetch protected aggregated dashboard stats, fetch user's own items,
 * and handle the multipart/form-data uploading to create new listings.
 */

document.addEventListener('DOMContentLoaded', () => {
  
  // Security Check
  if (!api.getToken()) {
    window.location.href = 'login.html';
    return;
  }

  const createPanel = document.getElementById('create-listing-panel');
  document.getElementById('btn-show-create').addEventListener('click', () => {
    createPanel.style.display = createPanel.style.display === 'none' ? 'block' : 'none';
  });

  // Load Data
  fetchDashboardStats();
  fetchMyListings();

  // Handle Form Submission (Multipart/Form-Data)
  const createForm = document.getElementById('create-listing-form');
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = document.getElementById('btn-submit-listing');
    btn.textContent = 'Uploading...';
    btn.disabled = true;

    // Use FormData for file uploads
    const formData = new FormData();
    formData.append('title', document.getElementById('l-title').value);
    formData.append('price', document.getElementById('l-price').value);
    formData.append('category', document.getElementById('l-category').value);
    formData.append('condition', document.getElementById('l-condition').value);
    formData.append('description', document.getElementById('l-description').value);
    formData.append('location', document.getElementById('l-location').value);

    // Append all selected image files
    const fileInput = document.getElementById('l-images');
    for (let i = 0; i < fileInput.files.length; i++) {
        formData.append('images', fileInput.files[i]);
    }

    // Call API (api.post dynamically deletes JSON boundary logic if body is FormData)
    const response = await api.post('/listings', formData);
    
    btn.textContent = 'Publish Listing';
    btn.disabled = false;

    if (response.status === 201) {
      alert('Listing created successfully!');
      createForm.reset();
      createPanel.style.display = 'none';
      
      // Refresh grids and stats
      fetchDashboardStats();
      fetchMyListings();
    } else {
      alert(response.data.message || 'Failed to create listing');
    }
  });
});

async function fetchDashboardStats() {
  const response = await api.get('/users/dashboard/stats');
  
  if (response.status === 200 && response.data.success) {
    const stats = response.data.data;
    document.getElementById('stat-active').textContent = stats.activeListings;
    document.getElementById('stat-sold').textContent = stats.soldItems;
    document.getElementById('stat-revenue').textContent = `$${stats.estimatedRevenue}`;
    
    // Display Trust Score cleanly, fallback to New Seller if no ratings exist
    const scoreStr = stats.totalRatings > 0 ? `${stats.trustScore} ★` : 'New';
    document.getElementById('stat-trust').textContent = scoreStr;
  }
}

async function fetchMyListings() {
  const container = document.getElementById('my-listings-feed');
  container.innerHTML = '<p>Loading your items...</p>';

  const response = await api.get('/listings/my/items');
  
  if (response.status === 200 && response.data.success) {
    const listings = response.data.data.listings;
    container.innerHTML = '';

    if (listings.length === 0) {
      container.innerHTML = `<p style="color:var(--text-secondary); grid-column:1/-1;">You have no active items. Click 'Sell an Item' above.</p>`;
      return;
    }

    listings.forEach(item => {
      const card = document.createElement('div');
      card.className = 'glass-card listing-card';

      const imgUrl = item.images && item.images.length > 0 
        ? `http://localhost:5000${item.images[0]}` 
        : 'https://via.placeholder.com/300x200/111/444?text=No+Image';

      card.innerHTML = `
        <img src="${imgUrl}" alt="${item.title}" class="listing-card-img" style="opacity: ${item.status === 'Sold' ? '0.5' : '1'};">
        <div class="listing-card-body">
          <div style="display:flex; justify-content:space-between; margin-bottom: 0.5rem;">
            <span style="font-size: 0.8rem; color: ${item.status==='Active' ? 'var(--success)' : 'var(--text-secondary)'}; font-weight:700;">${item.status}</span>
            <span style="font-size: 1.1rem; color: #fff; font-weight: 700;">$${item.price}</span>
          </div>
          <h3>${item.title}</h3>
          
          <div class="listing-meta" style="margin-top: 10px;">
             ${item.status === 'Active' 
              ? `<button class="btn btn-outline" style="width:100%; border-color:var(--brand-secondary); color:var(--brand-secondary);" onclick="markSold('${item._id}')">Mark as Sold</button>`
              : `<span style="text-align:center; width:100%; color:var(--text-secondary);">Item Closed</span>` 
            }
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  }
}

// Global hook to attach to the innerHTML button
window.markSold = async (id) => {
  if (confirm("Are you sure you want to mark this item as Sold? This cannot be undone.")) {
    const response = await api.patch(`/listings/${id}`, { status: 'Sold' });
    if (response.status === 200) {
      fetchDashboardStats();
      fetchMyListings();
    } else {
      alert(response.data.message);
    }
  }
};
