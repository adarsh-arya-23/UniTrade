/**
 * explore.js
 * 
 * Fetches listings from the public backend endpoint and handles 
 * dynamic search + filtering via query parameters.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Sync UI Auth State
  if (api.getToken()) {
    document.getElementById('nav-login').style.display = 'none';
    document.getElementById('nav-signup').style.display = 'none';
    document.getElementById('nav-dashboard').style.display = 'block';
    document.getElementById('nav-logout').style.display = 'block';
  }

  const feedContainer = document.getElementById('listings-feed');
  const loading = document.getElementById('loading');
  const searchForm = document.getElementById('search-form');
  const filterForm = document.getElementById('filter-form');

  // Load initially without filters
  fetchListings();

  // Handle Search Bar Submit
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    fetchListings();
  });

  // Handle Filter Panel Submit
  filterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    fetchListings();
  });

  async function fetchListings() {
    // Show loading
    feedContainer.innerHTML = '';
    loading.style.display = 'block';

    // Build query params
    const q = document.getElementById('search-query').value;
    const cat = document.getElementById('filter-category').value;
    const cond = document.getElementById('filter-condition').value;
    const minP = document.getElementById('filter-minPrice').value;
    const maxP = document.getElementById('filter-maxPrice').value;

    const params = new URLSearchParams();
    if (q) params.append('search', q);
    if (cat) params.append('category', cat);
    if (cond) params.append('condition', cond);
    if (minP) params.append('minPrice', minP);
    if (maxP) params.append('maxPrice', maxP);

    try {
      const response = await api.get(`/listings?${params.toString()}`);
      
      loading.style.display = 'none';

      if (response.status === 200 && response.data.success) {
        const listings = response.data.data.listings;
        
        if (listings.length === 0) {
          feedContainer.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding:3rem; color:var(--text-secondary);">No listings found matching your criteria.</div>`;
          return;
        }

        listings.forEach(item => {
          // Construct HTML for single card
          const card = document.createElement('div');
          card.className = 'glass-card listing-card';

          const imgUrl = item.images && item.images.length > 0 
            ? `http://localhost:5000${item.images[0]}` 
            : 'https://via.placeholder.com/300x200/111/444?text=No+Image';

          const sellerName = item.seller ? item.seller.name : 'Unknown';

          card.innerHTML = `
            <img src="${imgUrl}" alt="${item.title}" class="listing-card-img">
            <div class="listing-card-body">
              <div style="display:flex; justify-content:space-between; margin-bottom: 0.5rem;">
                <span style="font-size: 0.8rem; color: var(--brand-primary); text-transform:uppercase; font-weight:700;">${item.category}</span>
                <span style="font-size: 0.8rem; color: var(--text-secondary);">${item.condition}</span>
              </div>
              <h3>${item.title}</h3>
              <p style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 1rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                ${item.description}
              </p>
              
              <div class="listing-meta">
                <span class="price" style="font-size: 1.25rem; color: #fff; font-weight: 700;">$${item.price}</span>
                <button class="btn btn-primary" style="padding: 0.4rem 0.8rem;" onclick="viewItem('${item._id}')">View Details</button>
              </div>
            </div>
          `;
          feedContainer.appendChild(card);
        });
      }
    } catch (err) {
      loading.innerHTML = 'Failed to load listings. Ensure server is running.';
      console.error(err);
    }
  }

  // Globally expose the view function
  window.viewItem = (id) => {
    // In a full app, this would route to an item details page
    // e.g. window.location.href = `item.html?id=${id}`;
    alert(`This would navigate to item details for ID: ${id}`);
  };

});
