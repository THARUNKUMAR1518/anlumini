// Alumni Explorer Map JavaScript

// Helper function to handle LinkedIn URL opening
function openLinkedInProfile(linkedinUrl) {
    if (!linkedinUrl || linkedinUrl.trim() === '') {
        console.warn('No LinkedIn URL provided');
        return;
    }
    
    // Clean and validate the URL
    let cleanUrl = linkedinUrl.trim();
    
    // Add protocol if missing
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        cleanUrl = 'https://' + cleanUrl;
    }
    
    // Validate it's a LinkedIn URL
    if (!cleanUrl.includes('linkedin.com')) {
        console.warn('Invalid LinkedIn URL:', cleanUrl);
        alert('Invalid LinkedIn URL format');
        return;
    }
    
    console.log('Opening LinkedIn profile:', cleanUrl);
    window.open(cleanUrl, '_blank');
}

// Function called when "Explore on map" button is clicked
function exploreMap() {
    // Get the Around The World map container
    const worldMapContainer = document.querySelector('.world-map-container');
    
    // Create a transition overlay
    const transitionOverlay = document.createElement('div');
    transitionOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, rgba(139, 69, 19, 0.9), rgba(160, 82, 45, 0.9));
        z-index: 2000;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        color: white;
        font-size: 1.5rem;
        opacity: 0;
        transition: opacity 0.5s ease;
    `;
    
    transitionOverlay.innerHTML = `
        <div style="text-align: center;">
            <i class="fas fa-map-marked-alt" style="font-size: 3rem; margin-bottom: 1rem; color: #55c1e5;"></i>
            <h2 style="margin: 0 0 1rem 0;">Loading Interactive Alumni Map...</h2>
            <p style="margin: 0; opacity: 0.8;">Connecting alumni worldwide</p>
        </div>
    `;
    
    document.body.appendChild(transitionOverlay);
    
    // Show transition overlay
    setTimeout(() => {
        transitionOverlay.style.opacity = '1';
    }, 100);
    
    // After transition, create the interactive map
    setTimeout(() => {
        // Hide the Around The World container
        worldMapContainer.style.display = 'none';
        
        // Create interactive map container
        const interactiveMapContainer = document.createElement('div');
        interactiveMapContainer.className = 'interactive-map-section';
        interactiveMapContainer.innerHTML = `
            <div class="map-header">
                <h2><i class="fas fa-globe-americas"></i> Around the world our Alumni's</h2>
                <p>Explore our global alumni network with detailed locations and clustering</p>
            </div>
            
            <!-- Search Box -->
            <div style="margin-bottom: 15px; padding: 15px; background: linear-gradient(135deg, #f8f9fa, #e9ecef); border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                <h4 style="margin: 0 0 10px 0; color: #8B4513; font-size: 16px;"><i class="fas fa-search" style="margin-right: 8px;"></i>Search Alumni</h4>
                <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                    <input type="text" id="alumni-search-name" placeholder="Search by name..." style="flex: 1; min-width: 200px; padding: 10px; border: 2px solid #ddd; border-radius: 8px; font-size: 14px; transition: border-color 0.3s ease;" onkeyup="searchAlumni(event)">
                    <input type="number" id="alumni-search-year" placeholder="Pass out year..." style="width: 150px; padding: 10px; border: 2px solid #ddd; border-radius: 8px; font-size: 14px; transition: border-color 0.3s ease;" onkeyup="searchAlumni(event)">
                    <button onclick="searchAlumni()" style="background: #8B4513; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 600; transition: all 0.3s ease; display: flex; align-items: center; gap: 8px;" onmouseover="this.style.background='#A0522D'" onmouseout="this.style.background='#8B4513'">
                        <i class="fas fa-search"></i>Search
                    </button>
                    <button onclick="clearSearch()" style="background: #6c757d; color: white; border: none; padding: 10px 15px; border-radius: 8px; cursor: pointer; font-size: 14px; transition: all 0.3s ease;" onmouseover="this.style.background='#5a6268'" onmouseout="this.style.background='#6c757d'">
                        <i class="fas fa-times"></i>Clear
                    </button>
                </div>
                <div id="search-results" style="margin-top: 10px; font-size: 13px; color: #666;"></div>
            </div>
            
            <div id="alumni-map" style="width: 100%; height: 600px; border-radius: 12px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15); margin-bottom: 2rem; position: relative;"></div>
            <div class="map-controls">
                <button class="map-control-btn" onclick="backToStaticMap()" style="background-color: #8B4513; color: white; border: none; padding: 12px 20px; border-radius: 25px; font-size: 1rem; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: all 0.3s ease;">
                    <i class="fas fa-arrow-left"></i> Back to World Map
                </button>
            </div>
        `;
        
        // Insert the interactive map after the world map container
        worldMapContainer.parentNode.insertBefore(interactiveMapContainer, worldMapContainer.nextSibling);
        
        // Initialize the interactive map
        initializeInteractiveMap();
        
        // Remove transition overlay
        transitionOverlay.style.opacity = '0';
        setTimeout(() => {
            transitionOverlay.remove();
        }, 500);
        
        // Scroll to the new map
        setTimeout(() => {
            interactiveMapContainer.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center' 
            });
        }, 600);
        
    }, 1500);
}

// Function to return to the static world map
function backToStaticMap() {
    // Remove the interactive map section
    const interactiveMapSection = document.querySelector('.interactive-map-section');
    if (interactiveMapSection) {
        interactiveMapSection.remove();
    }
    
    // Show the Around The World container again
    const worldMapContainer = document.querySelector('.world-map-container');
    worldMapContainer.style.display = 'block';
    
    // Scroll back to the world map
    worldMapContainer.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' 
    });
}

function initializeInteractiveMap() {
    // Add custom CSS for detailed alumni popups
    const style = document.createElement('style');
    style.textContent = `
        .alumni-detailed-popup .leaflet-popup-content-wrapper {
            border-radius: 12px;
            padding: 0;
            overflow: hidden;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        }
        
        .alumni-detailed-popup .leaflet-popup-content {
            margin: 0;
            padding: 10px;
            width: auto !important;
        }
        
        .alumni-detailed-popup .leaflet-popup-tip {
            background: white;
        }
        
        .alumni-detailed-popup button:hover {
            opacity: 0.9;
            transform: translateY(-1px);
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        
        .alumni-detailed-popup .contact-button {
            transition: all 0.2s ease;
        }
        
        .alumni-marker-enhanced {
            z-index: 1000 !important;
        }
        
        .alumni-marker-enhanced:hover {
            z-index: 1001 !important;
        }
        
        .alumni-marker-enhanced div div:first-child:hover {
            transform: scale(1.2) !important;
            box-shadow: 0 3px 8px rgba(0,0,0,0.5) !important;
        }
        
        @media (max-width: 768px) {
            .alumni-detailed-popup .leaflet-popup-content-wrapper {
                max-width: 280px !important;
            }
        }
    `;
    document.head.appendChild(style);

    // Initialize the map (centered on KSREI location) - make it global
    window.map = L.map('alumni-map', {
        zoomControl: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        zoomSnap: 0.25,        // Allow fractional zoom levels for smoother transitions
        zoomDelta: 0.75,       // Zoom step size (increased for faster zoom)
        wheelPxPerZoomLevel: 60, // Pixels to scroll per zoom level (decreased for faster zoom)
        zoomAnimation: true,    // Enable smooth zoom animations
        zoomAnimationThreshold: 8, // Maximum zoom level for animations
        fadeAnimation: true,    // Enable fade animations for tiles
        markerZoomAnimation: true // Enable marker animations during zoom
    }).setView([11.364299092340605, 77.82825444429527], 6);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // College campus marker (KSREI coordinates)
    const collegeMarker = L.marker([11.364299092340605, 77.82825444429527])
        .addTo(map)
        .bindPopup('<b>KSREI</b><br>Main Campus<br><a href="#" target="_blank">Visit Campus Page</a>')
        .openPopup();

    // Custom icon for college
    const collegeIcon = L.divIcon({
        className: 'college-marker',
        html: '<div style="background-color: #800000; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
        iconSize: [26, 26],
        iconAnchor: [13, 13]
    });

    collegeMarker.setIcon(collegeIcon);

    // Import alumni data from separate data file
    // Note: The alumni data is now loaded from alumni-data.js
    // This keeps the map.js file clean and makes data management easier
    // Group data by different levels
    // Note: Alumni data is now imported from alumni-data.js file
    // This provides better organization and maintainability
    let currentMarkers = [];
    let currentZoomLevel = window.map.getZoom();

    // Make variables globally accessible for locate function
    window.currentMarkers = currentMarkers;
    window.currentZoomLevel = currentZoomLevel;

    function clearMarkers() {
        currentMarkers.forEach(marker => window.map.removeLayer(marker));
        currentMarkers = [];
        window.currentMarkers = currentMarkers; // Update global reference
    }

    // Make clearMarkers globally accessible
    window.clearMarkers = clearMarkers;

    function createClusterIcon(count, level, color = '#007bff', animate = false, startCount = 0) {
        let size = 30;
        let fontSize = '12px';
        
        if (level === 'country') {
            size = Math.min(70, 35 + count * 2);
            fontSize = '16px';
        } else if (level === 'state') {
            size = Math.min(60, 30 + count * 3);
            fontSize = '14px';
        } else if (level === 'district') {
            size = Math.min(50, 25 + count * 2);
            fontSize = '13px';
        } else if (level === 'village') {
            size = Math.min(45, 22 + count * 2);
            fontSize = '12px';
        } else {
            size = Math.min(40, 20 + count * 1.5);
            fontSize = '12px';
        }

        const uniqueId = `cluster-${Math.random().toString(36).substr(2, 9)}`;

        const icon = L.divIcon({
            className: 'cluster-marker',
            html: `<div id="${uniqueId}" style="
                background-color: ${color};
                width: ${size}px;
                height: ${size}px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: bold;
                font-size: ${fontSize};
                transition: all 0.3s ease;
                transform: scale(0.8);
            ">${animate ? startCount : count}</div>`,
            iconSize: [size, size],
            iconAnchor: [size/2, size/2]
        });

        // Add animation after icon is created
        if (animate) {
            setTimeout(() => {
                const element = document.getElementById(uniqueId);
                if (element) {
                    // Scale up animation
                    element.style.transform = 'scale(1.1)';
                    
                    // Animate the count
                    animateCount(element, startCount, count, 800);
                    
                    // Scale back to normal
                    setTimeout(() => {
                        element.style.transform = 'scale(1)';
                    }, 400);
                }
            }, 100);
        }

        return icon;
    }

    function animateCount(element, start, end, duration) {
        const startTime = performance.now();
        const difference = end - start;

        function updateCount(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function for smooth animation
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            const currentCount = Math.round(start + (difference * easedProgress));
            
            element.textContent = currentCount;
            
            if (progress < 1) {
                requestAnimationFrame(updateCount);
            }
        }
        
        requestAnimationFrame(updateCount);
    }

    function createIndividualIcon() {
        return L.divIcon({
            className: 'alumni-marker',
            html: '<div style="background-color: #007bff; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3); transition: all 0.3s ease;"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
        });
    }

    function createEnhancedIndividualIcon(alumni, showLabel = false) {
    // Determine color based on geocoding source for accuracy visualization
    const source = alumni.geocodingSource || 'default';
    let baseColor = '#007bff';
    if (source === 'google' || source === 'geocoded') baseColor = '#2ecc71'; // Green for precise
    else if (source === 'direct') baseColor = '#3498db';
    else if (source === 'fallback') baseColor = '#e67e22';
    else if (source === 'default' || source === 'default_fallback') baseColor = '#95a5a6';
    else if (source === 'location_object') baseColor = '#9b59b6';

    if (showLabel) {
            // Enhanced icon with name label for maximum zoom
            return L.divIcon({
                className: 'alumni-marker-enhanced',
                html: `
                    <div style="
                        position: relative;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                    ">
                        <div style="
                background-color: ${baseColor};
                            width: 20px;
                            height: 20px;
                            border-radius: 50%;
                            border: 3px solid white;
                            box-shadow: 0 2px 6px rgba(0,0,0,0.4);
                            transition: all 0.3s ease;
                            position: relative;
                            z-index: 2;
                        "></div>
                        <div style="
                background: ${baseColor}E6;
                            color: white;
                            padding: 2px 6px;
                            border-radius: 10px;
                            font-size: 10px;
                            font-weight: bold;
                            white-space: nowrap;
                            margin-top: 2px;
                            box-shadow: 0 1px 3px rgba(0,0,0,0.3);
                            border: 1px solid white;
                        ">${alumni.name.split(' ')[0]}</div>
                    </div>
                `,
                iconSize: [60, 40],
                iconAnchor: [30, 20]
            });
        } else {
            return L.divIcon({
                className: 'alumni-marker',
        html: `<div style="background-color: ${baseColor}; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3); transition: all 0.3s ease;"></div>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            });
        }
    }

    // Make createEnhancedIndividualIcon globally accessible
    window.createEnhancedIndividualIcon = createEnhancedIndividualIcon;

    function updateMarkersBasedOnZoom() {
        const zoom = window.map.getZoom();
        const previousZoom = currentZoomLevel;
        currentZoomLevel = zoom;
        window.currentZoomLevel = currentZoomLevel; // Update global reference
        
        clearMarkers();

        if (zoom <= 4) {
            // Country level clustering (global view)
            const countryGroups = {};
            const totalAlumni = alumniData.length;
            
            alumniData.forEach(alumni => {
                if (!countryGroups[alumni.country]) {
                    countryGroups[alumni.country] = {
                        count: 0,
                        lat: 0,
                        lng: 0,
                        alumni: []
                    };
                }
                countryGroups[alumni.country].count++;
                countryGroups[alumni.country].lat += alumni.lat;
                countryGroups[alumni.country].lng += alumni.lng;
                countryGroups[alumni.country].alumni.push(alumni);
            });

            Object.keys(countryGroups).forEach(country => {
                const group = countryGroups[country];
                const avgLat = group.lat / group.count;
                const avgLng = group.lng / group.count;
                
                // Animate from total count if first load or zooming out
                const shouldAnimate = previousZoom > 4;
                const startCount = shouldAnimate ? totalAlumni : group.count;
                
                const marker = L.marker([avgLat, avgLng], {
                    icon: createClusterIcon(group.count, 'country', '#dc3545', shouldAnimate, startCount)
                }).addTo(map);

                marker.bindPopup(`
                    <div style="text-align: center;">
                        <h4>${country}</h4>
                        <p><strong>${group.count} Alumni</strong></p>
                        <p>Click to zoom in for state/region view</p>
                        <small>Global Alumni Network</small>
                    </div>
                `);

                marker.on('click', function() {
                    window.map.flyTo([avgLat, avgLng], 6, {
                        animate: true,
                        duration: 1.5
                    });
                });

                currentMarkers.push(marker);
            });

        } else if (zoom <= 6) {
            // State level clustering
            const stateGroups = {};
            const totalAlumni = alumniData.length;
            
            alumniData.forEach(alumni => {
                const stateKey = `${alumni.state}, ${alumni.country}`;
                if (!stateGroups[stateKey]) {
                    stateGroups[stateKey] = {
                        count: 0,
                        lat: 0,
                        lng: 0,
                        alumni: [],
                        state: alumni.state,
                        country: alumni.country
                    };
                }
                stateGroups[stateKey].count++;
                stateGroups[stateKey].lat += alumni.lat;
                stateGroups[stateKey].lng += alumni.lng;
                stateGroups[stateKey].alumni.push(alumni);
            });

            Object.keys(stateGroups).forEach(stateKey => {
                const group = stateGroups[stateKey];
                const avgLat = group.lat / group.count;
                const avgLng = group.lng / group.count;
                
                // Animate from country count if zooming in from country level
                const shouldAnimate = previousZoom <= 4 || previousZoom > 6;
                let startCount = group.count;
                
                if (previousZoom <= 4) {
                    // Find the country this state belongs to and use its count
                    const countryCount = alumniData.filter(a => a.country === group.country).length;
                    startCount = countryCount;
                }
                
                const marker = L.marker([avgLat, avgLng], {
                    icon: createClusterIcon(group.count, 'state', '#800000', shouldAnimate, startCount)
                }).addTo(map);

                marker.bindPopup(`
                    <div style="text-align: center;">
                        <h4>${group.state}</h4>
                        <p>${group.country}</p>
                        <p><strong>${group.count} Alumni</strong></p>
                        <p>Click to zoom in for district view</p>
                    </div>
                `);

                marker.on('click', function() {
                    window.map.flyTo([avgLat, avgLng], 8, {
                        animate: true,
                        duration: 1.5
                    });
                });

                currentMarkers.push(marker);
            });

        } else if (zoom <= 8) {
            // District level clustering
            const districtGroups = {};
            alumniData.forEach(alumni => {
                const key = `${alumni.district}, ${alumni.state}, ${alumni.country}`;
                if (!districtGroups[key]) {
                    districtGroups[key] = {
                        count: 0,
                        lat: 0,
                        lng: 0,
                        alumni: [],
                        district: alumni.district,
                        state: alumni.state,
                        country: alumni.country
                    };
                }
                districtGroups[key].count++;
                districtGroups[key].lat += alumni.lat;
                districtGroups[key].lng += alumni.lng;
                districtGroups[key].alumni.push(alumni);
            });

            Object.keys(districtGroups).forEach(key => {
                const group = districtGroups[key];
                const avgLat = group.lat / group.count;
                const avgLng = group.lng / group.count;
                
                // Animate from state count if zooming in from state level
                const shouldAnimate = previousZoom <= 6 || previousZoom > 8;
                let startCount = group.count;
                
                if (previousZoom <= 6) {
                    // Find the state this district belongs to and use its count
                    const stateCount = alumniData.filter(a => a.state === group.state && a.country === group.country).length;
                    startCount = stateCount;
                } else if (previousZoom > 8) {
                    // Coming from village view
                    startCount = group.alumni.length;
                }
                
                const marker = L.marker([avgLat, avgLng], {
                    icon: createClusterIcon(group.count, 'district', '#28a745', shouldAnimate, startCount)
                }).addTo(map);

                marker.bindPopup(`
                    <div style="text-align: center;">
                        <h4>${group.district}</h4>
                        <p>${group.state}, ${group.country}</p>
                        <p><strong>${group.count} Alumni</strong></p>
                        <p>Click to zoom in for village/area view</p>
                    </div>
                `);

                marker.on('click', function() {
                    window.map.flyTo([avgLat, avgLng], 10, {
                        animate: true,
                        duration: 1.5
                    });
                });

                currentMarkers.push(marker);
            });

        } else if (zoom <= 35) {
            // Village level clustering
            const villageGroups = {};
            alumniData.forEach(alumni => {
                const key = `${alumni.village}, ${alumni.district}, ${alumni.state}, ${alumni.country}`;
                if (!villageGroups[key]) {
                    villageGroups[key] = {
                        count: 0,
                        lat: 0,
                        lng: 0,
                        alumni: [],
                        village: alumni.village,
                        district: alumni.district,
                        state: alumni.state,
                        country: alumni.country
                    };
                }
                villageGroups[key].count++;
                villageGroups[key].lat += alumni.lat;
                villageGroups[key].lng += alumni.lng;
                villageGroups[key].alumni.push(alumni);
            });

            Object.keys(villageGroups).forEach(key => {
                const group = villageGroups[key];
                const avgLat = group.lat / group.count;
                const avgLng = group.lng / group.count;
                
                // Animate from district count if zooming in from district level
                const shouldAnimate = previousZoom <= 8 || previousZoom > 10;
                let startCount = group.count;
                
                if (previousZoom <= 8) {
                    // Find the district this village belongs to and use its count
                    const districtCount = alumniData.filter(a => a.district === group.district && a.state === group.state && a.country === group.country).length;
                    startCount = districtCount;
                } else if (previousZoom > 10) {
                    // Coming from individual view
                    startCount = group.alumni.length;
                }
                
                const marker = L.marker([avgLat, avgLng], {
                    icon: createClusterIcon(group.count, 'v', '#ffc107', shouldAnimate, startCount)
                }).addTo(map);

                // Create enhanced village popup with detailed alumni list and locate buttons
                const countryFlag = getCountryFlag(group.country);
                const detailedPopupContent = `
                    
                            <div style="max-height: 250px; overflow-y: auto; font-size: 12px;">
                                ${group.alumni.map((alumni, index) => `
                                    <div style="margin-bottom: 8px; padding: 10px; background: linear-gradient(135deg, #fff8e1, #f9f3e3); border-radius: 6px; border-left: 3px solid #ffc107;">
                                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                                            <div style="background: #ffc107; color: white; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px;">
                                                ${alumni.name.charAt(0)}
                                            </div>
                                            <div style="flex: 1;">
                                                <div style="font-weight: bold; color: #ffc107; font-size: 13px;">${alumni.name}</div>
                                                <div style="color: #666; margin-top: 1px; font-size: 11px;">Passed out ${alumni.year}</div>
                                            </div>
                                        </div>
                                        <div style="display: flex; gap: 4px;">
                                            <button onclick="locateAlumniWithDetails(${alumni.lat}, ${alumni.lng}, '${alumni.name.replace(/'/g, "\\'")}', '${alumni.designation.replace(/'/g, "\\'")}', '${alumni.company.replace(/'/g, "\\'")}', '${alumni.department.replace(/'/g, "\\'")}', '${alumni.year}', '${alumni.email}', '${alumni.phone}', '${alumni.village.replace(/'/g, "\\'")}', '${alumni.city.replace(/'/g, "\\'")}', '${alumni.district.replace(/'/g, "\\'")}', '${alumni.state.replace(/'/g, "\\'")}', '${alumni.country.replace(/'/g, "\\'")}', '${alumni.pincode}', '${alumni.degree.replace(/'/g, "\\'")}', '${alumni.industry.replace(/'/g, "\\'")}', '${alumni.experience}', '${alumni.linkedin || ''}', '${alumni.achievements ? (Array.isArray(alumni.achievements) ? alumni.achievements.join('|').replace(/'/g, "\\'") : alumni.achievements.replace(/'/g, "\\'")) : ''}')" 
                                                    style="flex: 1; background: #ffc107; color: white; border: none; padding: 6px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 600; transition: all 0.2s ease;"
                                                    onmouseover="this.style.background='#ffb300'" onmouseout="this.style.background='#ffc107'">
                                                <i class="fas fa-map-marker-alt" style="margin-right: 4px; color: white;"></i><span style="color: white;">Locate</span>
                                            </button>
                                            ${alumni.linkedin ? `
                                                <button onclick="openLinkedInProfile('${alumni.linkedin}')" 
                                                        style="background: #0077b5; color: white; border: none; padding: 6px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; transition: all 0.2s ease;">
                                                    <i class="fab fa-linkedin"></i>
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                            <div style="background: #fff8e1; padding: 10px; border-radius: 6px; font-size: 12px;">
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                                    <div><strong>Pincode:</strong> ${group.alumni[0].pincode}</div>
                                    <div><strong>District:</strong> ${group.district}</div>
                                    <div><strong>State:</strong> ${group.state}</div>
                                </div>
                                <div style="margin-top: 8px; padding: 6px; background: rgba(229, 184, 49, 0.2); border-radius: 4px;">
                                    <strong>Company:</strong> ${[...new Set(group.alumni.map(a => a.company))].slice(0, 3).join(', ')}${group.alumni.length > 3 ? '...' : ''}
                                </div>
                            </div>
                        </div>

                    </div>
                `;

                marker.bindPopup(detailedPopupContent, {
                    maxWidth: 400,
                    className: 'village-detailed-popup'
                });

                marker.on('click', function() {
                    window.map.flyTo([avgLat, avgLng], 12, {
                        animate: true,
                        duration: 1.5
                    });
                });

                currentMarkers.push(marker);
            });

        } else {
            // Individual markers with staggered appearance animation and enhanced details (zoom > 10)
            alumniData.forEach((alumni, index) => {
                setTimeout(() => {
                    // Create enhanced individual icon with name label for max zoom
                    const isMaxZoom = window.map.getZoom() >= 12;
                    const marker = L.marker([alumni.lat, alumni.lng], {
                        icon: createEnhancedIndividualIcon(alumni, isMaxZoom)
                    }).addTo(map);

                    // Add popup appearance animation
                    const markerElement = marker.getElement();
                    if (markerElement) {
                        markerElement.style.opacity = '0';
                        markerElement.style.transform = 'scale(0.5)';
                        markerElement.style.transition = 'all 0.3s ease';
                        
                        setTimeout(() => {
                            markerElement.style.opacity = '1';
                            markerElement.style.transform = 'scale(1)';
                        }, 50);
                    }

                    const countryFlag = getCountryFlag(alumni.country);
                    
                    // Enriched popup: include company, designation, and company address (fullAddress)
                    const popupContent = `
                        <div style="min-width: 270px; max-width: 340px; font-family: Arial, sans-serif;">
                            <!-- Header Section -->
                            <div style="background: linear-gradient(135deg, #8B4513, #A0522D); color: white; padding: 15px; margin: -10px -10px 15px -10px; border-radius: 8px 8px 0 0; text-align: center;">
                                <div style="background: white; color: #8B4513; width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.2); margin: 0 auto 10px auto;">
                                    ${alumni.name.charAt(0)}
                                </div>
                                <h3 style="margin: 0 0 4px 0; font-size: 18px; color: white;">${alumni.name}</h3>
                                <p style="margin: 0; opacity: 0.9; font-size: 13px; color: white;">Batch: ${alumni.year}</p>
                            </div>

                            <!-- Professional Info -->
                            <div style="background: #fff7f0; padding: 10px 12px; border-radius: 6px; margin-bottom: 12px; border-left: 4px solid #FFB066;">
                                <div style="font-size: 13px; color: #444; line-height: 1.4;">
                                    <div style="margin-bottom:4px;">
                                        <i class="fas fa-briefcase" style="color:#d2691e; margin-right:6px;"></i>
                                        <strong>${alumni.designation}</strong>
                                    </div>
                                    <div style="margin-bottom:4px;">
                                        <i class="fas fa-building" style="color:#d2691e; margin-right:6px;"></i>
                                        ${alumni.company}
                                    </div>
                                    <div style="display:flex; align-items:flex-start; gap:6px;">
                                        <i class="fas fa-map-marker-alt" style="color:#d2691e; margin-top:2px;"></i>
                                        <span style="font-size:12px;">${alumni.fullAddress || (alumni.city + ', ' + alumni.state + ', ' + alumni.country)}</span>
                                    </div>
                                </div>
                            </div>

                            <!-- LinkedIn / Contact -->
                            <div style="text-align: center; margin-bottom: 10px;">
                                ${alumni.linkedin ? `
                                    <button onclick=\"openLinkedInProfile('${alumni.linkedin}')\" style=\"background:#0077b5;color:white;border:none;padding:10px 16px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;transition:all .2s ease;display:inline-flex;align-items:center;gap:6px;\" onmouseover=\"this.style.transform='translateY(-1px)';this.style.boxShadow='0 2px 4px rgba(0,0,0,0.2)'\" onmouseout=\"this.style.transform='translateY(0)';this.style.boxShadow='none'\">
                                        <i class=\"fab fa-linkedin\" style=\"font-size:15px;\"></i>Connect
                                    </button>
                                ` : `
                                    <div style=\"background:#f1f3f5;padding:10px;border-radius:6px;color:#666;font-size:12px;\">
                                        <i class=\"fas fa-info-circle\" style=\"margin-right:5px;\"></i>No LinkedIn
                                    </div>
                                `}
                            </div>

                            <!-- Meta / Source -->
                            <div style="font-size:11px; color:#666; text-align:center; margin-top:4px;">
                                Location source: <strong>${alumni.geocodingSource}</strong>
                            </div>
                        </div>
                    `;

                    marker.bindPopup(popupContent, {
                        maxWidth: 450,
                        className: 'alumni-detailed-popup'
                    });

                    currentMarkers.push(marker);
                }, index * 50); // Staggered animation delay
            });
        }
    }

    // Make updateMarkersBasedOnZoom globally accessible
    window.updateMarkersBasedOnZoom = updateMarkersBasedOnZoom;

    function getCountryFlag(country) {
        const flags = {
            'India': '🇮🇳',
            'United States': '🇺🇸',
            'Canada': '🇨🇦',
            'United Kingdom': '🇬🇧',
            'Australia': '🇦🇺',
            'Germany': '🇩🇪',
            'Singapore': '🇸🇬',
            'United Arab Emirates': '🇦🇪',
            'Japan': '🇯🇵',
            'South Korea': '🇰🇷',
            'France': '🇫🇷',
            'Netherlands': '🇳🇱',
            'Switzerland': '🇨🇭',
            'Sweden': '🇸🇪'
        };
        return flags[country] || '🌍';
    }

    // Make getCountryFlag globally accessible
    window.getCountryFlag = getCountryFlag;

    // Listen for zoom changes
    window.map.on('zoomend', function() {
        updateMarkersBasedOnZoom();
    });

    // Listen for zoom changes to update marker styles in real-time
    window.map.on('zoom', function() {
        const currentZoom = window.map.getZoom();
        // Update marker styles during zoom for better UX
        if (currentZoom > 10) {
            currentMarkers.forEach(marker => {
                const markerElement = marker.getElement();
                if (markerElement && markerElement.classList.contains('alumni-marker-enhanced')) {
                    const isMaxZoom = currentZoom >= 12;
                    const nameLabel = markerElement.querySelector('div > div:last-child');
                    if (nameLabel) {
                        nameLabel.style.display = isMaxZoom ? 'block' : 'none';
                    }
                }
            });
        }
    });

    // Initial load
    updateMarkersBasedOnZoom();

    // Add map controls
    map.addControl(new L.Control.Scale());

    // Add zoom level indicator
    const zoomIndicator = L.control({position: 'bottomleft'});
    zoomIndicator.onAdd = function(map) {
        const div = L.DomUtil.create('div', 'zoom-indicator');
        div.style.cssText = `
            background: rgba(255, 255, 255, 0.9);
            padding: 8px 12px;
            border-radius: 5px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
            font-size: 12px;
            font-weight: bold;
        `;
        return div;
    };
    zoomIndicator.addTo(map);

    function updateZoomIndicator() {
        const zoom = map.getZoom();
        let text = '';
        if (zoom <= 4) {
            text = 'Global View - Alumni by Country';
        } else if (zoom <= 6) {
            text = 'Regional View - Alumni by State/Province';
        } else if (zoom <= 8) {
            text = 'District View - Alumni by District/City';
        } else if (zoom <= 10) {
            text = 'Village View - Alumni by Village/Area';
        } else if (zoom < 12) {
            text = 'Individual View - All Alumni';
        } else {
            text = 'Maximum Detail View - Enhanced Alumni Profiles';
        }
        document.querySelector('.zoom-indicator').innerHTML = text;
    }

    map.on('zoomend', updateZoomIndicator);
    updateZoomIndicator();
}

// Global function to locate individual alumni with detailed popup from village view
function locateAlumniWithDetails(lat, lng, name, designation, company, department, year, email, phone, village, city, district, state, country, pincode, degree, industry, experience, linkedin, achievements) {
    // Create and show detailed popup without zooming
    // Clear existing markers and create individual markers
    window.currentMarkers.forEach(marker => window.map.removeLayer(marker));
    window.currentMarkers = [];
    
    // Create the specific alumni marker
    const marker = L.marker([lat, lng], {
        icon: window.createEnhancedIndividualIcon({name: name}, true)
    }).addTo(window.map);

    const countryFlag = window.getCountryFlag(country);
    const achievementsArray = achievements ? achievements.split('|') : [];
    
    // Enriched alumni profile popup including company address
    const popupContent = `
        <div style="min-width: 270px; max-width: 360px; font-family: Arial, sans-serif;">
            <div style="background: linear-gradient(135deg, #8B4513, #A0522D); color: white; padding: 15px; margin: -10px -10px 15px -10px; border-radius: 8px 8px 0 0; text-align: center;">
                <div style="background: white; color: #8B4513; width: 54px; height: 54px; border-radius: 50%; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:20px; box-shadow:0 2px 4px rgba(0,0,0,0.2); margin:0 auto 10px;">${name.charAt(0)}</div>
                <h3 style="margin:0 0 4px 0; font-size:19px; color:white;">${name}</h3>
                <p style="margin:0; opacity:0.85; font-size:13px; color:white;">Batch: ${year}</p>
            </div>
            <div style="background:#fff7f0; padding:10px 12px; border-radius:6px; margin-bottom:12px; border-left:4px solid #FFB066; font-size:13px; line-height:1.4; color:#444;">
                <div style="margin-bottom:4px;"><i class=\"fas fa-briefcase\" style=\"color:#d2691e; margin-right:6px;\"></i><strong>${designation}</strong></div>
                <div style="margin-bottom:4px;"><i class=\"fas fa-building\" style=\"color:#d2691e; margin-right:6px;\"></i>${company}</div>
                <div style="display:flex; align-items:flex-start; gap:6px;">
                    <i class=\"fas fa-map-marker-alt\" style=\"color:#d2691e; margin-top:2px;\"></i>
                    <span style=\"font-size:12px;\">${village ? (village + ', ') : ''}${city}, ${state}, ${country}${pincode ? (' - ' + pincode) : ''}</span>
                </div>
            </div>
            <div style="text-align:center; margin-bottom:10px;">
                ${linkedin ? `<button onclick=\"openLinkedInProfile('${linkedin}')\" style=\"background:#0077b5;color:white;border:none;padding:10px 16px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;transition:all .2s ease;display:inline-flex;align-items:center;gap:6px;\" onmouseover=\"this.style.transform='translateY(-1px)';this.style.boxShadow='0 2px 4px rgba(0,0,0,0.2)'\" onmouseout=\"this.style.transform='translateY(0)';this.style.boxShadow='none'\"><i class=\"fab fa-linkedin\" style=\"font-size:15px;\"></i>Connect</button>` : `<div style=\"background:#f1f3f5;padding:10px;border-radius:6px;color:#666;font-size:12px;\"><i class=\"fas fa-info-circle\" style=\"margin-right:5px;\"></i>No LinkedIn</div>`}
            </div>
            <div style="font-size:11px; color:#666; text-align:center;">Location source: <strong>company</strong></div>
        </div>`;

    marker.bindPopup(popupContent, {
        maxWidth: 550,
        className: 'alumni-detailed-popup'
    }).openPopup();

    window.currentMarkers.push(marker);
}

// Optional: Allow clicking on static map image to also trigger interactive map
document.addEventListener('DOMContentLoaded', function() {
    const staticMapImage = document.getElementById('alumni-map-image');
    if (staticMapImage) {
        staticMapImage.addEventListener('click', exploreMap);
    }
});

// Global search functionality for alumni
function searchAlumni(event) {
    // If called from keyup event, only proceed if Enter was pressed
    if (event && event.type === 'keyup' && event.key !== 'Enter') {
        return;
    }
    
    const nameQuery = document.getElementById('alumni-search-name').value.toLowerCase().trim();
    const yearQuery = document.getElementById('alumni-search-year').value.trim();
    const resultsDiv = document.getElementById('search-results');
    
    if (!nameQuery && !yearQuery) {
        resultsDiv.innerHTML = '<span style="color: #dc3545;"><i class="fas fa-info-circle"></i> Please enter a name or pass out year to search</span>';
        return;
    }
    
    // Filter alumni based on search criteria
    const filteredAlumni = alumniData.filter(alumni => {
        const nameMatch = !nameQuery || alumni.name.toLowerCase().includes(nameQuery);
        const yearMatch = !yearQuery || alumni.year.toString() === yearQuery;
        return nameMatch && yearMatch;
    });
    
    if (filteredAlumni.length === 0) {
        resultsDiv.innerHTML = '<span style="color: #dc3545;"><i class="fas fa-exclamation-triangle"></i> No alumni found matching your search criteria</span>';
        return;
    }
    
    // Display search results
    if (filteredAlumni.length === 1) {
        const alumni = filteredAlumni[0];
        resultsDiv.innerHTML = `<span style="color: #28a745;"><i class="fas fa-check-circle"></i> Found: <strong>${alumni.name}</strong> (Passed out ${alumni.year}) - Locating on map...</span>`;
        
        // Locate the alumni on the map
        setTimeout(() => {
            locateAlumniWithDetails(
                alumni.lat, alumni.lng, alumni.name, alumni.designation, alumni.company,
                alumni.department, alumni.year, alumni.email, alumni.phone, alumni.village,
                alumni.city, alumni.district, alumni.state, alumni.country, alumni.pincode,
                alumni.degree, alumni.industry, alumni.experience, alumni.linkedin || '',
                alumni.achievements ? (Array.isArray(alumni.achievements) ? alumni.achievements.join('|') : alumni.achievements) : ''
            );
        }, 1000);
        
    } else {
        // Multiple results - show a list
        const resultsList = filteredAlumni.map(alumni => 
            `<div style="display: inline-block; margin: 2px; padding: 4px 8px; background: #e3f2fd; border-radius: 12px; cursor: pointer; font-size: 12px; transition: all 0.2s ease;" 
                  onclick="locateAlumniFromSearch('${alumni.name.replace(/'/g, "\\'")}', ${alumni.year}, ${alumni.lat}, ${alumni.lng}, '${alumni.designation.replace(/'/g, "\\'")}', '${alumni.company.replace(/'/g, "\\'")}', '${alumni.department.replace(/'/g, "\\'")}', '${alumni.email}', '${alumni.phone}', '${alumni.village.replace(/'/g, "\\'")}', '${alumni.city.replace(/'/g, "\\'")}', '${alumni.district.replace(/'/g, "\\'")}', '${alumni.state.replace(/'/g, "\\'")}', '${alumni.country.replace(/'/g, "\\'")}', '${alumni.pincode}', '${alumni.degree.replace(/'/g, "\\'")}', '${alumni.industry.replace(/'/g, "\\'")}', '${alumni.experience}', '${alumni.linkedin || ''}', '${alumni.achievements ? (Array.isArray(alumni.achievements) ? alumni.achievements.join('|').replace(/'/g, "\\'") : alumni.achievements.replace(/'/g, "\\'")) : ''}')"
                  onmouseover="this.style.background='#bbdefb'" onmouseout="this.style.background='#e3f2fd'">
                <i class="fas fa-map-marker-alt" style="margin-right: 4px; color: #1976d2;"></i>
                <strong>${alumni.name}</strong> (${alumni.year})
            </div>`
        ).join('');
        
        resultsDiv.innerHTML = `
            <div style="color: #1976d2; margin-bottom: 8px;">
                <i class="fas fa-users"></i> Found ${filteredAlumni.length} alumni. Click on any name to locate:
            </div>
            <div style="max-height: 100px; overflow-y: auto;">
                ${resultsList}
            </div>
        `;
    }
}

// Function to locate alumni from search results
function locateAlumniFromSearch(name, year, lat, lng, designation, company, department, email, phone, village, city, district, state, country, pincode, degree, industry, experience, linkedin, achievements) {
    const resultsDiv = document.getElementById('search-results');
    resultsDiv.innerHTML = `<span style="color: #28a745;"><i class="fas fa-check-circle"></i> Locating: <strong>${name}</strong> (Passed out ${year}) on map...</span>`;
    
    setTimeout(() => {
        locateAlumniWithDetails(lat, lng, name, designation, company, department, year, email, phone, village, city, district, state, country, pincode, degree, industry, experience, linkedin, achievements);
    }, 500);
}

// Function to clear search
function clearSearch() {
    document.getElementById('alumni-search-name').value = '';
    document.getElementById('alumni-search-year').value = '';
    document.getElementById('search-results').innerHTML = '';
    
    // Reset map to show all markers based on current zoom
    if (window.updateMarkersBasedOnZoom) {
        window.updateMarkersBasedOnZoom();
    }
}
