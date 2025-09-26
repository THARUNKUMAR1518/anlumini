document.addEventListener('DOMContentLoaded', function () {
    const sliderWrapper = document.querySelector('.slider-wrapper');
    const slides = document.querySelectorAll('.slide');
    const nextBtn = document.querySelector('.next-btn');
    const prevBtn = document.querySelector('.prev-btn');
    
    let currentIndex = 0;
    const totalSlides = slides.length;

    // Function to move to the next slide
    function showNextSlide() {
        currentIndex = (currentIndex + 1) % totalSlides;
        updateSliderPosition();
    }

    // Function to move to the previous slide
    function showPrevSlide() {
        currentIndex = (currentIndex - 1 + totalSlides) % totalSlides;
        updateSliderPosition();
    }

    // Function to update the slider's transform style
    function updateSliderPosition() {
        sliderWrapper.style.transform = `translateX(-${currentIndex * 100}%)`;
    }

    // Event listeners for buttons
    nextBtn.addEventListener('click', showNextSlide);
    prevBtn.addEventListener('click', showPrevSlide);

    // Ensure all slide images are properly sized
    function ensureImageSizing() {
        slides.forEach(slide => {
            const img = slide.querySelector('img');
            if (img) {
                // Force consistent sizing
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'cover';
                img.style.objectPosition = 'center';
                
                // Handle image load events
                img.addEventListener('load', function() {
                    this.style.opacity = '1';
                });
                
                img.addEventListener('error', function() {
                    // Fallback for broken images
                    this.style.background = 'linear-gradient(135deg, #1e40af, #ea580c)';
                    this.style.display = 'flex';
                    this.style.alignItems = 'center';
                    this.style.justifyContent = 'center';
                    this.style.color = 'white';
                    this.style.fontSize = '1.5rem';
                    this.style.fontWeight = 'bold';
                    this.innerHTML = 'Alumni Portal Image';
                });
            }
        });
    }

    // Initialize image sizing
    ensureImageSizing();

    // Automatic sliding every 2 seconds continuously
    setInterval(showNextSlide, 2000);
});

// City animation function for interactive city clicks
function animateCity(cityElement, cityName) {
    // Create a ripple effect
    const ripple = document.createElement('div');
    ripple.className = 'city-ripple';
    cityElement.appendChild(ripple);
    
    // Trigger the animation
    cityElement.style.animation = 'none';
    cityElement.style.transform = 'translate(-50%, -50%) scale(1.3)';
    cityElement.style.zIndex = '15';
    
    // Highlight the explore button
    const exploreButton = document.querySelector('.world-map-button');
    exploreButton.style.animation = 'buttonPulse 1s ease-in-out 3';
    exploreButton.style.boxShadow = '0 0 20px #55c1e5';
    
    // Alumni data using actual coordinates from map.js
    const alumniData = [
        // Tamil Nadu (India) - Using exact coordinates from map.js
        { lat: 11.364299092340605, lng: 77.82825444429527, name: "John Smith", year: "2015", city: "Erode", district: "Erode", state: "Tamil Nadu", country: "India" },
        { lat: 11.350, lng: 77.820, name: "Priya Sharma", year: "2018", city: "Erode", district: "Erode", state: "Tamil Nadu", country: "India" },
        { lat: 13.0827, lng: 80.2707, name: "Sarah Johnson", year: "2018", city: "Chennai", district: "Chennai", state: "Tamil Nadu", country: "India" },
        { lat: 13.090, lng: 80.280, name: "Raj Kumar", year: "2016", city: "Chennai", district: "Chennai", state: "Tamil Nadu", country: "India" },
        { lat: 13.070, lng: 80.260, name: "Meera Nair", year: "2019", city: "Chennai", district: "Chennai", state: "Tamil Nadu", country: "India" },
        { lat: 11.0168, lng: 76.9558, name: "Emily Davis", year: "2020", city: "Coimbatore", district: "Coimbatore", state: "Tamil Nadu", country: "India" },
        { lat: 11.020, lng: 76.960, name: "Arun Patel", year: "2017", city: "Coimbatore", district: "Coimbatore", state: "Tamil Nadu", country: "India" },
        
        // Karnataka (India)
        { lat: 12.9716, lng: 77.5946, name: "Mike Wilson", year: "2012", city: "Bangalore", district: "Bangalore", state: "Karnataka", country: "India" },
        { lat: 12.980, lng: 77.600, name: "Anita Singh", year: "2014", city: "Bangalore", district: "Bangalore", state: "Karnataka", country: "India" },
        { lat: 12.960, lng: 77.580, name: "Vikram Roy", year: "2021", city: "Bangalore", district: "Bangalore", state: "Karnataka", country: "India" },
        
        // Kerala (India)
        { lat: 9.9312, lng: 76.2673, name: "David Brown", year: "2016", city: "Kochi", district: "Ernakulam", state: "Kerala", country: "India" },
        { lat: 9.940, lng: 76.270, name: "Lakshmi Menon", year: "2013", city: "Kochi", district: "Ernakulam", state: "Kerala", country: "India" },
        { lat: 8.5241, lng: 76.9366, name: "Lisa Garcia", year: "2014", city: "Trivandrum", district: "Thiruvananthapuram", state: "Kerala", country: "India" },
        
        // International Alumni - Using exact coordinates from map.js
        { lat: 37.7749, lng: -122.4194, name: "Rahul Krishnan", year: "2014", city: "San Francisco", district: "San Francisco County", state: "California", country: "United States" },
        { lat: 40.7128, lng: -74.0060, name: "Arjun Mehta", year: "2018", city: "New York", district: "Manhattan", state: "New York", country: "United States" },
        { lat: 51.5074, lng: -0.1278, name: "Nikhil Sharma", year: "2017", city: "London", district: "Greater London", state: "England", country: "United Kingdom" },
        { lat: -33.8688, lng: 151.2093, name: "Karthik Reddy", year: "2018", city: "Sydney", district: "Sydney Metropolitan", state: "New South Wales", country: "Australia" },
        { lat: 43.6532, lng: -79.3832, name: "Ravi Patel", year: "2016", city: "Toronto", district: "Toronto Division", state: "Ontario", country: "Canada" }
    ];
    
    // Filter alumni by the selected city
    const cityAlumni = alumniData.filter(alumni => 
        alumni.city.toLowerCase() === cityName.toLowerCase() || 
        (cityName === 'Bengaluru' && alumni.city === 'Bangalore')
    );
    
    // Create alumni list HTML using actual coordinate data
    let alumniListHTML = '';
    if (cityAlumni.length > 0) {
        alumniListHTML = cityAlumni.map(alumni => `
            <div style="background: #f8f9fa; padding: 12px; margin: 8px 0; border-radius: 8px; border-left: 4px solid #8B4513;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                    <div style="display: flex; align-items: center;">
                        <i class="fas fa-user-graduate" style="color: #8B4513; margin-right: 8px;"></i>
                        <strong style="color: #333; font-size: 1.1rem;">${alumni.name}</strong>
                    </div>
                    <span style="color: #666; font-size: 0.9rem;">Class of ${alumni.year}</span>
                </div>
                <div style="margin-left: 24px; color: #666; font-size: 0.9rem;">
                    <div style="margin-bottom: 4px;">
                        <i class="fas fa-map-marker-alt" style="color: #8B4513; margin-right: 6px; width: 14px;"></i>
                        📍 ${alumni.city}, ${alumni.district}
                    </div>
                    <div style="margin-bottom: 4px;">
                        <i class="fas fa-globe" style="color: #8B4513; margin-right: 6px; width: 14px;"></i>
                        ${alumni.state}, ${alumni.country}
                    </div>
                    <div style="font-size: 0.8rem; color: #999; margin-top: 6px;">
                        <i class="fas fa-crosshairs" style="margin-right: 4px;"></i>
                        Coordinates: ${alumni.lat.toFixed(4)}°, ${alumni.lng.toFixed(4)}°
                    </div>
                </div>
            </div>
        `).join('');
    } else {
        alumniListHTML = `
            <div style="text-align: center; padding: 20px; color: #666;">
                <i class="fas fa-search" style="font-size: 2rem; margin-bottom: 10px; opacity: 0.5;"></i>
                <p>No alumni data available for ${cityName}.</p>
                <p style="font-size: 0.9rem; opacity: 0.8;">Try exploring the interactive map for more locations!</p>
            </div>
        `;
    }
    
    // Create a popup with alumni details using coordinates
    const popup = document.createElement('div');
    popup.className = 'city-popup alumni-city-popup';
    popup.innerHTML = `
        <div class="popup-content">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 15px;">
                <h4 style="margin: 0; color: #8B4513;">
                    <i class="fas fa-map-marker-alt"></i> ${cityName} Alumni Network
                </h4>
                <button onclick="closeAlumniCityPopup(this)" style="background: none; border: none; font-size: 1.5rem; color: #666; cursor: pointer; padding: 0; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center;" onmouseover="this.style.background='#f0f0f0'" onmouseout="this.style.background='none'">
                    ×
                </button>
            </div>
            
            <div style="background: #e8f4fd; padding: 10px; border-radius: 6px; margin-bottom: 15px; font-size: 0.9rem;">
                <i class="fas fa-info-circle" style="color: #0066cc; margin-right: 6px;"></i>
                <strong>Found ${cityAlumni.length} alumni</strong> in ${cityName} using precise geographic coordinates
            </div>
            
            <div style="max-height: 300px; overflow-y: auto; margin-bottom: 15px;">
                ${alumniListHTML}
            </div>
            
            <div style="text-align: center; padding: 15px; background: #e8f4fd; border-radius: 8px; margin-top: 15px;">
                <p style="margin: 0 0 10px 0; color: #333; font-weight: 600;">
                    <i class="fas fa-map-marked-alt" style="margin-right: 6px;"></i>
                    Explore Interactive Map for Full Details
                </p>
                <button onclick="exploreMap()" style="background: #8B4513; color: white; border: none; padding: 12px 20px; border-radius: 25px; font-size: 1rem; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#A0522D'" onmouseout="this.style.background='#8B4513'">
                    <i class="fas fa-external-link-alt"></i> View on Interactive Map
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(popup);
    
    // Show popup with animation
    setTimeout(() => {
        popup.classList.add('show');
    }, 100);
    
    // Reset city animation after delay
    setTimeout(() => {
        cityElement.style.animation = 'locationFloat 4s ease-in-out infinite';
        cityElement.style.transform = 'translate(-50%, -50%)';
        cityElement.style.zIndex = '5';
        ripple.remove();
        
        // Reset explore button
        exploreButton.style.animation = '';
        exploreButton.style.boxShadow = '';
    }, 2000);
}

// Function to close alumni city popup
function closeAlumniCityPopup(buttonElement) {
    const popup = buttonElement.closest('.alumni-city-popup');
    if (popup) {
        popup.classList.remove('show');
        setTimeout(() => {
            popup.remove();
        }, 300);
    }
}
