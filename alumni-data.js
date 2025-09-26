// Alumni Data - Dynamic database integration for KSREI Alumni Portal
// This file handles alumni data fetching from MongoDB database and provides fallback static data

// Global variable to store alumni data
let alumniData = [];
let isDataLoaded = false;
let isLoading = false;

// Database configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Function to fetch alumni data from database
async function fetchAlumniFromDatabase() {
    if (isLoading) {
        console.log('Data fetch already in progress...');
        return;
    }
    
    if (isDataLoaded) {
        console.log('Alumni data already loaded');
        return alumniData;
    }
    
    isLoading = true;
    console.log('🔄 Fetching alumni data from database...');
    
    try {
        // 1. Try lightweight coordinates endpoint first (optimized for map)
        let usedCoordinatesEndpoint = false;
        try {
            const coordResp = await fetch(`${API_BASE_URL}/alumni/coordinates?limit=5000`, {
                method: 'GET',
                headers: { 'Accept': 'application/json' }
            });
            if (coordResp.ok) {
                const coordJson = await coordResp.json();
                const coordArray = coordJson?.data?.coordinates;
                if (Array.isArray(coordArray) && coordArray.length) {
                    console.log(`📌 Using /alumni/coordinates endpoint (${coordArray.length} records)`);
                    alumniData = coordArray.map((c,i) => ({
                        lat: c.lat,
                        lng: c.lng,
                        name: c.name || `Alumni ${i+1}`,
                        year: c.year || 'Unknown',
                        college: c.college || 'Unknown',
                        degree: 'Not specified',
                        specialization: '',
                        city: c.city || 'Unknown',
                        district: c.city || 'Unknown',
                        state: c.state || 'Unknown',
                        country: c.country || 'Unknown',
                        village: c.city || 'Unknown',
                        pincode: '',
                        company: c.company || 'Not specified',
                        designation: c.position || 'Not specified',
                        industry: 'Not specified',
                        experience: '0 years',
                        department: 'Not specified',
                        email: '',
                        phone: '',
                        linkedin: c.linkedinProfile || c.linkedin || '',
                        achievements: [],
                        interests: [],
                        skills: [],
                        currentLocation: c.fullAddress || `${c.city || ''} ${c.state || ''}`.trim(),
                        fullAddress: c.fullAddress || '',
                        geocodingSource: c.source || 'unknown',
                        geocodingDate: null,
                        placeId: null,
                        addressComponents: null,
                        coordinateAccuracy: 'high',
                        originalRecord: c
                    }));
                    usedCoordinatesEndpoint = true;
                }
            }
        } catch(innerCoordErr) {
            console.warn('⚠️ Coordinates endpoint failed, falling back to full alumni fetch:', innerCoordErr.message);
        }

        if (usedCoordinatesEndpoint) {
            isDataLoaded = true;
            isLoading = false;
            const stats = getDataSourceStats();
            showDataSourceNotification('database_success', stats);
            if (window.updateMarkersBasedOnZoom) window.updateMarkersBasedOnZoom();
            return alumniData;
        }

        // 2. Fallback: fetch full alumni objects
        // Request a larger batch so the map has enough points (adjust limit as needed)
        const response = await fetch(`${API_BASE_URL}/alumni?limit=1000`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const apiResponse = await response.json();
        // Support multiple shapes: { success, data: { alumni: [...] } } OR { alumni: [...] } OR raw array
        const records = apiResponse?.data?.alumni || apiResponse?.alumni || apiResponse;
        if (!Array.isArray(records)) {
            throw new Error('API response did not contain alumni array at data.alumni or alumni');
        }
        console.log(`✅ Successfully fetched ${records.length} alumni records from database (databaseType: ${apiResponse?.data?.databaseType || 'Unknown'})`);
        
        // Transform database data to map format with enhanced geocoding support
    alumniData = records.map((alumni, index) => {
            // Normalize backend fields (Mongo schema uses firstName/lastName, currentLocation, etc.)
            const firstName = alumni.firstName || alumni.name?.split(' ')[0] || 'Unknown';
            const lastName = alumni.lastName || (alumni.name?.split(' ').slice(1).join(' ') || '');
            const fullName = alumni.fullName || alumni.name || `${firstName} ${lastName}`.trim();

            // Coordinate extraction (prioritize nested currentLocation.coordinates)
            let latitude, longitude, coordinateSource = 'default';

            const cl = alumni.currentLocation || {};
            const clCoords = cl.coordinates || {};

            // Preferred order: canonical short fields (lat/lng) then legacy (latitude/longitude)
            if (clCoords.lat != null && clCoords.lng != null) {
                latitude = parseFloat(clCoords.lat);
                longitude = parseFloat(clCoords.lng);
                coordinateSource = cl.geocodingSource || 'geocoded';
                console.log(`📍 [${index + 1}] Using currentLocation.coordinates.lat/lng for ${fullName}: ${latitude}, ${longitude}`);
            } else if (clCoords.latitude != null && clCoords.longitude != null) {
                latitude = parseFloat(clCoords.latitude);
                longitude = parseFloat(clCoords.longitude);
                coordinateSource = cl.geocodingSource || 'geocoded_legacy';
                console.log(`📍 [${index + 1}] Using currentLocation.coordinates.latitude/longitude for ${fullName}: ${latitude}, ${longitude}`);
            } else if (alumni.coordinates?.latitude != null && alumni.coordinates?.longitude != null) { // legacy path
                latitude = parseFloat(alumni.coordinates.latitude);
                longitude = parseFloat(alumni.coordinates.longitude);
                coordinateSource = alumni.geocodingSource || 'geocoded';
                console.log(`📍 [${index + 1}] Using root coordinates for ${fullName}: ${latitude}, ${longitude}`);
            } else if (alumni.latitude != null && alumni.longitude != null) {
                latitude = parseFloat(alumni.latitude);
                longitude = parseFloat(alumni.longitude);
                coordinateSource = 'direct';
                console.log(`📍 [${index + 1}] Using direct latitude/longitude for ${fullName}: ${latitude}, ${longitude}`);
            } else if (alumni.lat != null && alumni.lng != null) {
                latitude = parseFloat(alumni.lat);
                longitude = parseFloat(alumni.lng);
                coordinateSource = 'direct';
                console.log(`📍 [${index + 1}] Using lat/lng for ${fullName}: ${latitude}, ${longitude}`);
            } else if (alumni.location?.latitude != null && alumni.location?.longitude != null) { // alternative nested
                latitude = parseFloat(alumni.location.latitude);
                longitude = parseFloat(alumni.location.longitude);
                coordinateSource = 'location_object';
                console.log(`📍 [${index + 1}] Using location object for ${fullName}: ${latitude}, ${longitude}`);
            } else {
                const cityGuess = cl.city || alumni.city;
                const stateGuess = cl.state || alumni.state;
                const countryGuess = cl.country || alumni.country || 'India';
                latitude = getDefaultLatitude(cityGuess, stateGuess, countryGuess);
                longitude = getDefaultLongitude(cityGuess, stateGuess, countryGuess);
                coordinateSource = 'default';
                console.log(`📍 [${index + 1}] Using default coordinates for ${fullName} (${cityGuess}): ${latitude}, ${longitude}`);
            }

            if (isNaN(latitude) || isNaN(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
                console.warn(`⚠️ Invalid coordinates for ${fullName}, reverting to defaults`);
                const cityGuess = cl.city || alumni.city;
                const stateGuess = cl.state || alumni.state;
                const countryGuess = cl.country || alumni.country || 'India';
                latitude = getDefaultLatitude(cityGuess, stateGuess, countryGuess);
                longitude = getDefaultLongitude(cityGuess, stateGuess, countryGuess);
                coordinateSource = 'default_fallback';
            }

            const city = cl.city || alumni.city || 'Unknown';
            const state = cl.state || alumni.state || 'Unknown';
            const country = cl.country || alumni.country || 'India';
            const fullAddress = cl.fullAddress || alumni.fullAddress || `${city}, ${state}, ${country}`;

            return {
                lat: latitude,
                lng: longitude,
                name: fullName,
                year: alumni.yearOfGraduation || alumni.yearOfPassing || alumni.year || 'Unknown',
                college: alumni.college || 'Unknown',
                degree: alumni.degree || alumni.qualification || 'Not specified',
                specialization: alumni.specialization || '',
                city,
                district: alumni.district || cl.district || city,
                state,
                country,
                village: alumni.village || alumni.area || city,
                pincode: alumni.pincode || cl.addressComponents?.postalCode || '000000',
                company: alumni.currentCompany || alumni.company || 'Not specified',
                designation: alumni.currentPosition || alumni.position || alumni.jobTitle || 'Not specified',
                industry: alumni.industry || 'Not specified',
                experience: (alumni.workExperience != null ? `${alumni.workExperience} years` : (alumni.experience || '0 years')),
                department: alumni.department || alumni.branch || alumni.course || alumni.specialization || 'Not specified',
                email: alumni.email || '',
                phone: alumni.phone || '',
                linkedin: alumni.linkedinProfile || alumni.linkedin || '',
                achievements: alumni.achievements || [],
                interests: alumni.interests || [],
                skills: alumni.skills || [],
                currentLocation: `${city}, ${state}`,
                fullAddress,
                geocodingSource: coordinateSource,
                geocodingDate: cl.geocodedAt || alumni.geocodingDate || null,
                placeId: cl.placeId || alumni.placeId || null,
                addressComponents: cl.addressComponents || alumni.addressComponents || null,
                coordinateAccuracy: coordinateSource === 'geocoded' ? 'high' : coordinateSource === 'direct' ? 'medium' : 'low',
                originalRecord: alumni // keep full original for debugging/popups
            };
        });
        
        isDataLoaded = true;
        isLoading = false;
        
        // Show success notification with statistics
        const stats = getDataSourceStats();
        showDataSourceNotification('database_success', stats);
        
        // Trigger map update if map is already loaded
        if (window.updateMarkersBasedOnZoom) {
            window.updateMarkersBasedOnZoom();
        }
        
        return alumniData;
        
    } catch (error) {
        console.error('❌ Error fetching alumni data from database:', error);
        console.log('📦 Loading fallback static data...');
        
        // Load fallback static data
        alumniData = getFallbackAlumniData();
        isDataLoaded = true;
        isLoading = false;
        
        // Show user-friendly error message with fallback info
        const stats = getDataSourceStats();
        showDataSourceNotification('database_error', stats);
        
        return alumniData;
    }
}

// Function to get default coordinates based on location
function getDefaultLatitude(city, state, country) {
    const defaultCoordinates = {
        // India - Tamil Nadu
        'Chennai': 13.0827, 'Erode': 11.3643, 'Coimbatore': 11.0168,
        'Salem': 11.6643, 'Madurai': 9.9252, 'Tiruchirapalli': 10.7905,
        // India - Karnataka
        'Bangalore': 12.9716, 'Mysore': 12.2958, 'Mangalore': 12.9141,
        // India - Kerala
        'Kochi': 9.9312, 'Trivandrum': 8.5241, 'Calicut': 11.2588,
        // India - Other states
        'Mumbai': 19.0760, 'Delhi': 28.7041, 'Hyderabad': 17.3850,
        'Pune': 18.5204, 'Kolkata': 22.5726,
        // International
        'New York': 40.7128, 'London': 51.5074, 'Toronto': 43.6532,
        'Sydney': -33.8688, 'Dubai': 25.2048, 'Singapore': 1.3521
    };
    
    return defaultCoordinates[city] || 
           (country === 'India' ? 20.5937 : 
            country === 'United States' ? 39.8283 : 
            51.1657); // Default to Europe center
}

function getDefaultLongitude(city, state, country) {
    const defaultCoordinates = {
        // India - Tamil Nadu
        'Chennai': 80.2707, 'Erode': 77.8283, 'Coimbatore': 76.9558,
        'Salem': 78.1460, 'Madurai': 78.1198, 'Tiruchirapalli': 78.7047,
        // India - Karnataka
        'Bangalore': 77.5946, 'Mysore': 76.6394, 'Mangalore': 74.8560,
        // India - Kerala
        'Kochi': 76.2673, 'Trivandrum': 76.9366, 'Calicut': 75.7804,
        // India - Other states
        'Mumbai': 72.8777, 'Delhi': 77.1025, 'Hyderabad': 78.4867,
        'Pune': 73.8567, 'Kolkata': 88.3639,
        // International
        'New York': -74.0060, 'London': -0.1278, 'Toronto': -79.3832,
        'Sydney': 151.2093, 'Dubai': 55.2708, 'Singapore': 103.8198
    };
    
    return defaultCoordinates[city] || 
           (country === 'India' ? 78.9629 : 
            country === 'United States' ? -95.5795 : 
            10.4515); // Default to Europe center
}

// Function to show data source notification
function showDataSourceNotification(type) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'database_error' ? '#ff6b6b' : '#4ecdc4'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        font-family: Arial, sans-serif;
        font-size: 14px;
        max-width: 350px;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    
    if (type === 'database_error') {
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-exclamation-triangle" style="font-size: 18px;"></i>
                <div>
                    <strong>Database Connection Failed</strong><br>
                    <small>Using offline demo data for map display</small>
                </div>
            </div>
        `;
    } else {
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-check-circle" style="font-size: 18px;"></i>
                <div>
                    <strong>Database Connected</strong><br>
                    <small>Loaded ${alumniData.length} alumni records</small>
                </div>
            </div>
        `;
    }
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Function to refresh alumni data from database
async function refreshAlumniData() {
    console.log('🔄 Refreshing alumni data...');
    isDataLoaded = false;
    isLoading = false;
    alumniData = [];
    
    await fetchAlumniFromDatabase();
    
    // Update map if it exists
    if (window.updateMarkersBasedOnZoom) {
        window.updateMarkersBasedOnZoom();
    }
    
    console.log('✅ Alumni data refreshed successfully');
}

// Function to get fallback static data (reduced version for demo)
function getFallbackAlumniData() {
    return [
    // Tamil Nadu (India)
    // { 
    //     lat: 11.364299092340605, lng: 77.82825444429527, 
    //     name: "John Smith", year: "2015", 
    //     city: "Erode", district: "Erode", state: "Tamil Nadu", country: "India",
    //     village: "Kasipalayam", pincode: "638002",
    //     company: "Tech Innovations Pvt Ltd", designation: "Senior Software Engineer",
    //     industry: "Information Technology", experience: "8 years",
    //     department: "Computer Science Engineering", degree: "B.Tech",
    //     email: "john.smith@techinnov.com", phone: "+91-9876543210",
    //     linkedin: "linkedin.com/in/johnsmith-tech", 
    //     achievements: [
    //         "Led 5 major projects successfully",
    //         "AWS Certified Solutions Architect",
    //         "Mentor for junior developers"
    //     ],
    //     currentLocation: "Erode, Tamil Nadu"
    // },
    // { 
    //     lat: 11.350, lng: 77.820, 
    //     name: "Priya Sharma", year: "2018", 
    //     city: "Erode", district: "Erode", state: "Tamil Nadu", country: "India",
    //     village: "Modakurichi", pincode: "638104",
    //     company: "Infosys Limited", designation: "Technology Analyst",
    //     industry: "Information Technology", experience: "5 years",
    //     department: "Electronics and Communication", degree: "B.E",
    //     email: "priya.sharma@infosys.com", phone: "+91-9876543211",
    //     linkedin: "linkedin.com/in/priyasharma-ece",
    //     achievements: [
    //         "Infosys Mysore Best Performer Award 2020",
    //         "Scrum Master Certified",
    //         "Led cross-functional teams"
    //     ],
    //     currentLocation: "Erode, Tamil Nadu"
    // },
    // { 
    //     lat: 13.0827, lng: 80.2707, 
    //     name: "Sarah Johnson", year: "2018", 
    //     city: "Chennai", district: "Chennai", state: "Tamil Nadu", country: "India",
    //     village: "Perambur", pincode: "600011",
    //     company: "Cognizant Technology Solutions", designation: "Associate Director",
    //     industry: "Consulting & IT Services", experience: "6 years",
    //     department: "Information Technology", degree: "B.Tech",
    //     email: "sarah.johnson@cognizant.com", phone: "+91-9876543212",
    //     linkedin: "linkedin.com/in/sarahjohnson-it",
    //     achievements: [
    //         "Promoted twice in 4 years",
    //         "Led team of 15 developers",
    //         "Client satisfaction award winner"
    //     ],
    //     currentLocation: "Chennai, Tamil Nadu"
    // },
    // { 
    //     lat: 13.090, lng: 80.280, 
    //     name: "Raj Kumar", year: "2016", 
    //     city: "Chennai", district: "Chennai", state: "Tamil Nadu", country: "India",
    //     village: "Tambaram", pincode: "600045",
    //     company: "Tata Consultancy Services", designation: "Senior Consultant",
    //     industry: "Information Technology", experience: "7 years",
    //     department: "Computer Science Engineering", degree: "B.Tech",
    //     email: "raj.kumar@tcs.com", phone: "+91-9876543213",
    //     linkedin: "linkedin.com/in/rajkumar-tcs",
    //     achievements: [
    //         "TCS Best Employee 2021",
    //         "Certified PMP Professional",
    //         "Digital transformation expert"
    //     ],
    //     currentLocation: "Chennai, Tamil Nadu"
    // },
    // { 
    //     lat: 13.070, lng: 80.260, 
    //     name: "Meera Nair", year: "2019", 
    //     city: "Chennai", district: "Chennai", state: "Tamil Nadu", country: "India",
    //     village: "Velachery", pincode: "600042",
    //     company: "HCL Technologies", designation: "Technical Lead",
    //     industry: "Information Technology", experience: "4 years",
    //     department: "Software Engineering", degree: "B.Tech",
    //     email: "meera.nair@hcl.com", phone: "+91-9876543214",
    //     linkedin: "linkedin.com/in/meeranair-hcl",
    //     achievements: [
    //         "HCL Ideapreneurship Award Winner",
    //         "Full Stack Developer",
    //         "Open source contributor"
    //     ],
    //     currentLocation: "Chennai, Tamil Nadu"
    // },
    // { 
    //     lat: 11.0168, lng: 76.9558, 
    //     name: "Emily Davis", year: "2020", 
    //     city: "Coimbatore", district: "Coimbatore", state: "Tamil Nadu", country: "India",
    //     village: "Gandhipuram", pincode: "641012",
    //     company: "Zoho Corporation", designation: "Product Manager",
    //     industry: "Software Products", experience: "3 years",
    //     department: "Computer Applications", degree: "MCA",
    //     email: "emily.davis@zoho.com", phone: "+91-9876543215",
    //     linkedin: "linkedin.com/in/emilydavis-zoho",
    //     achievements: [
    //         "Launched 2 successful products",
    //         "Agile Certified",
    //         "Customer experience innovator"
    //     ],
    //     currentLocation: "Coimbatore, Tamil Nadu"
    // },
    // { 
    //     lat: 11.020, lng: 76.960, 
    //     name: "Arun Patel", year: "2017", 
    //     city: "Coimbatore", district: "Coimbatore", state: "Tamil Nadu", country: "India",
    //     village: "Peelamedu", pincode: "641004",
    //     company: "Robert Bosch India", designation: "Senior Design Engineer",
    //     industry: "Automotive", experience: "6 years",
    //     department: "Mechanical Engineering", degree: "B.E",
    //     email: "arun.patel@bosch.com", phone: "+91-9876543216",
    //     linkedin: "linkedin.com/in/arunpatel-bosch",
    //     achievements: [
    //         "3 Patents filed in automotive technology",
    //         "Six Sigma Green Belt Certified",
    //         "Innovation excellence award"
    //     ],
    //     currentLocation: "Coimbatore, Tamil Nadu"
    // },
    
    // // Karnataka (India)
    // { 
    //     lat: 12.9716, lng: 77.5946, 
    //     name: "Mike Wilson", year: "2012", 
    //     city: "Bangalore", district: "Bangalore", state: "Karnataka", country: "India",
    //     village: "Whitefield", pincode: "560066",
    //     company: "Microsoft India", designation: "Principal Software Engineer",
    //     industry: "Technology", experience: "11 years",
    //     department: "Computer Science Engineering", degree: "B.Tech",
    //     email: "mike.wilson@microsoft.com", phone: "+91-9876543217",
    //     linkedin: "linkedin.com/in/mikewilson-microsoft",
    //     achievements: [
    //         "Microsoft MVP Award recipient",
    //         "Led Azure development team",
    //         "Cloud architecture expert"
    //     ],
    //     currentLocation: "Bangalore, Karnataka"
    // },
    // { 
    //     lat: 12.980, lng: 77.600, 
    //     name: "Anita Singh", year: "2014", 
    //     city: "Bangalore", district: "Bangalore", state: "Karnataka", country: "India",
    //     village: "Electronic City", pincode: "560100",
    //     company: "Flipkart", designation: "Senior Product Manager",
    //     industry: "E-commerce", experience: "9 years",
    //     department: "Industrial Engineering", degree: "B.Tech",
    //     email: "anita.singh@flipkart.com", phone: "+91-9876543218",
    //     linkedin: "linkedin.com/in/anitasingh-flipkart",
    //     achievements: [
    //         "Launched Flipkart Plus program",
    //         "Product Excellence Award",
    //         "E-commerce strategy expert"
    //     ],
    //     currentLocation: "Bangalore, Karnataka"
    // },
    // { 
    //     lat: 12.960, lng: 77.580, 
    //     name: "Vikram Roy", year: "2021", 
    //     city: "Bangalore", district: "Bangalore", state: "Karnataka", country: "India",
    //     village: "Koramangala", pincode: "560034",
    //     company: "Swiggy", designation: "Software Engineer",
    //     industry: "Food Technology", experience: "2 years",
    //     department: "Computer Science Engineering", degree: "B.Tech",
    //     email: "vikram.roy@swiggy.com", phone: "+91-9876543219",
    //     linkedin: "linkedin.com/in/vikramroy-swiggy",
    //     achievements: [
    //         "Best Fresher Award 2021",
    //         "React.js Expert",
    //         "Food delivery algorithm optimizer"
    //     ],
    //     currentLocation: "Bangalore, Karnataka"
    // },
    
    // // Kerala (India)
    // { 
    //     lat: 9.9312, lng: 76.2673, 
    //     name: "David Brown", year: "2016", 
    //     city: "Kochi", district: "Ernakulam", state: "Kerala", country: "India",
    //     village: "Kakkanad", pincode: "682030",
    //     company: "UST Global", designation: "Technical Architect",
    //     industry: "Software Services", experience: "7 years",
    //     department: "Information Technology", degree: "B.Tech",
    //     email: "david.brown@ust.com", phone: "+91-9876543220",
    //     linkedin: "linkedin.com/in/davidbrown-ust",
    //     achievements: [
    //         "UST Innovation Award",
    //         "Cloud Architecture Specialist",
    //         "Digital transformation leader"
    //     ],
    //     currentLocation: "Kochi, Kerala"
    // },
    // { 
    //     lat: 9.940, lng: 76.270, 
    //     name: "Lakshmi Menon", year: "2013", 
    //     city: "Kochi", district: "Ernakulam", state: "Kerala", country: "India",
    //     village: "Edappally", pincode: "682024",
    //     company: "IBS Software", designation: "Lead Business Analyst",
    //     industry: "Aviation Software", experience: "10 years",
    //     department: "Computer Applications", degree: "MCA",
    //     email: "lakshmi.menon@ibs.com", phone: "+91-9876543221",
    //     linkedin: "linkedin.com/in/lakshmimenson-ibs",
    //     achievements: [
    //         "IBS Excellence Award",
    //         "Aviation Domain Expert",
    //         "Global client engagement specialist"
    //     ],
    //     currentLocation: "Kochi, Kerala"
    // },
    // { 
    //     lat: 8.5241, lng: 76.9366, 
    //     name: "Lisa Garcia", year: "2014", 
    //     city: "Trivandrum", district: "Thiruvananthapuram", state: "Kerala", country: "India",
    //     village: "Technopark", pincode: "695581",
    //     company: "Tata Elxsi", designation: "Senior Design Engineer",
    //     industry: "Product Design", experience: "9 years",
    //     department: "Electronics Engineering", degree: "B.Tech",
    //     email: "lisa.garcia@tataelxsi.com", phone: "+91-9876543222",
    //     linkedin: "linkedin.com/in/lisagarcia-tataelxsi",
    //     achievements: [
    //         "5 Product Patents filed",
    //         "Embedded Systems Expert",
    //         "IoT innovation specialist"
    //     ],
    //     currentLocation: "Trivandrum, Kerala"
    // },
    
    // // Telangana (India)
    // { 
    //     lat: 17.3850, lng: 78.4867, 
    //     name: "James Miller", year: "2019", 
    //     city: "Hyderabad", district: "Hyderabad", state: "Telangana", country: "India",
    //     village: "HITEC City", pincode: "500081",
    //     company: "Amazon India", designation: "Software Development Engineer II",
    //     industry: "E-commerce & Cloud", experience: "4 years",
    //     department: "Computer Science Engineering", degree: "B.Tech",
    //     email: "james.miller@amazon.com", phone: "+91-9876543223",
    //     linkedin: "linkedin.com/in/jamesmiller-amazon",
    //     achievements: [
    //         "Amazon Bar Raiser certified",
    //         "AWS Solutions Architect",
    //         "Scalable systems expert"
    //     ],
    //     currentLocation: "Hyderabad, Telangana"
    // },
    // { 
    //     lat: 17.390, lng: 78.490, 
    //     name: "Sneha Reddy", year: "2015", 
    //     city: "Hyderabad", district: "Hyderabad", state: "Telangana", country: "India",
    //     village: "Gachibowli", pincode: "500032",
    //     company: "Facebook (Meta)", designation: "Data Scientist",
    //     industry: "Social Media & Technology", experience: "8 years",
    //     department: "Information Technology", degree: "B.Tech",
    //     email: "sneha.reddy@meta.com", phone: "+91-9876543224",
    //     linkedin: "linkedin.com/in/snehareddy-meta",
    //     achievements: [
    //         "Meta Hackathon Winner 2020",
    //         "ML Research Publications",
    //         "AI ethics advocate"
    //     ],
    //     currentLocation: "Hyderabad, Telangana"
    // },
    
    // // Maharashtra (India)
    // { 
    //     lat: 19.0760, lng: 72.8777, 
    //     name: "Jennifer Taylor", year: "2017", 
    //     city: "Mumbai", district: "Mumbai", state: "Maharashtra", country: "India",
    //     village: "Powai", pincode: "400076",
    //     company: "Goldman Sachs", designation: "Vice President - Technology",
    //     industry: "Investment Banking", experience: "6 years",
    //     department: "Computer Engineering", degree: "B.Tech",
    //     email: "jennifer.taylor@gs.com", phone: "+91-9876543225",
    //     linkedin: "linkedin.com/in/jennifertaylor-gs",
    //     achievements: [
    //         "Goldman Sachs Excellence Award",
    //         "FinTech Innovation Leader",
    //         "Risk management systems expert"
    //     ],
    //     currentLocation: "Mumbai, Maharashtra"
    // },
    // { 
    //     lat: 19.080, lng: 72.880, 
    //     name: "Arjun Gupta", year: "2020", 
    //     city: "Mumbai", district: "Mumbai", state: "Maharashtra", country: "India",
    //     village: "Andheri East", pincode: "400069",
    //     company: "JPMorgan Chase", designation: "Associate Software Engineer",
    //     industry: "Financial Services", experience: "3 years",
    //     department: "Information Technology", degree: "B.Tech",
    //     email: "arjun.gupta@jpmorgan.com", phone: "+91-9876543226",
    //     linkedin: "linkedin.com/in/arjungupta-jpmorgan",
    //     achievements: [
    //         "JPMorgan Code for Good Hackathon Winner",
    //         "Java Expert certification",
    //         "Blockchain technology specialist"
    //     ],
    //     currentLocation: "Mumbai, Maharashtra"
    // },
    
    // // United States
    // { 
    //     lat: 37.7749, lng: -122.4194, 
    //     name: "Rahul Krishnan", year: "2014", 
    //     city: "San Francisco", district: "San Francisco County", state: "California", country: "United States",
    //     village: "Mission District", pincode: "94110",
    //     company: "Google", designation: "Senior Software Engineer",
    //     industry: "Technology", experience: "9 years",
    //     department: "Computer Science Engineering", degree: "B.Tech",
    //     email: "rahul.krishnan@google.com", phone: "+1-415-555-0123",
    //     linkedin: "linkedin.com/in/rahulkrishnan-google",
    //     achievements: [
    //         "Google Innovation Award recipient",
    //         "TensorFlow Core Contributor",
    //         "Machine learning research pioneer"
    //     ],
    //     currentLocation: "San Francisco, California, USA"
    // },
    // { 
    //     lat: 37.780, lng: -122.420, 
    //     name: "Emma Thompson", year: "2016", 
    //     city: "San Francisco", district: "San Francisco County", state: "California", country: "United States",
    //     village: "SOMA District", pincode: "94107",
    //     company: "Salesforce", designation: "Principal Product Manager",
    //     industry: "Cloud Software", experience: "7 years",
    //     department: "Computer Science", degree: "B.Tech",
    //     email: "emma.thompson@salesforce.com", phone: "+1-415-555-0124",
    //     linkedin: "linkedin.com/in/emma-thompson-sf",
    //     achievements: [
    //         "Salesforce Trailblazer Award",
    //         "CRM innovation leader",
    //         "Customer success advocate"
    //     ],
    //     currentLocation: "San Francisco, California, USA"
    // },
    // { 
    //     lat: 40.7128, lng: -74.0060, 
    //     name: "Arjun Mehta", year: "2018", 
    //     city: "New York", district: "Manhattan", state: "New York", country: "United States",
    //     village: "Financial District", pincode: "10004",
    //     company: "Morgan Stanley", designation: "Vice President - Technology",
    //     industry: "Investment Banking", experience: "5 years",
    //     department: "Financial Engineering", degree: "B.Tech",
    //     email: "arjun.mehta@morganstanley.com", phone: "+1-212-555-0125",
    //     linkedin: "linkedin.com/in/arjun-mehta-ms",
    //     achievements: [
    //         "Morgan Stanley Innovation Award",
    //         "Algorithmic trading systems architect",
    //         "FinTech thought leader"
    //     ],
    //     currentLocation: "New York, New York, USA"
    // },
    // { 
    //     lat: 40.720, lng: -74.000, 
    //     name: "Jessica Chen", year: "2019", 
    //     city: "New York", district: "Manhattan", state: "New York", country: "United States",
    //     village: "Tribeca", pincode: "10013",
    //     company: "Netflix", designation: "Senior Data Scientist",
    //     industry: "Streaming & Entertainment", experience: "4 years",
    //     department: "Data Science", degree: "B.Tech",
    //     email: "jessica.chen@netflix.com", phone: "+1-212-555-0126",
    //     linkedin: "linkedin.com/in/jessica-chen-netflix",
    //     achievements: [
    //         "Netflix Recommendation Algorithm Developer",
    //         "Machine Learning Expert",
    //         "Data-driven content strategy pioneer"
    //     ],
    //     currentLocation: "New York, New York, USA"
    // },
    // { 
    //     lat: 47.6062, lng: -122.3321, 
    //     name: "Pradeep Kumar", year: "2017", 
    //     city: "Seattle", district: "King County", state: "Washington", country: "United States",
    //     village: "Capitol Hill", pincode: "98102",
    //     company: "Amazon", designation: "Principal Engineer",
    //     industry: "E-commerce & Cloud", experience: "6 years",
    //     department: "Computer Science", degree: "B.Tech",
    //     email: "pradeep.kumar@amazon.com", phone: "+1-206-555-0127",
    //     linkedin: "linkedin.com/in/pradeep-kumar-amazon",
    //     achievements: [
    //         "Amazon Leadership Principle Champion",
    //         "AWS Architecture Expert",
    //         "Distributed systems specialist"
    //     ],
    //     currentLocation: "Seattle, Washington, USA"
    // },
    // { 
    //     lat: 32.7767, lng: -96.7970, 
    //     name: "Sanjay Iyer", year: "2015", 
    //     city: "Dallas", district: "Dallas County", state: "Texas", country: "United States",
    //     village: "Downtown Dallas", pincode: "75201",
    //     company: "Texas Instruments", designation: "Senior Hardware Engineer",
    //     industry: "Semiconductor", experience: "8 years",
    //     department: "Electronics", degree: "B.Tech",
    //     email: "sanjay.iyer@ti.com", phone: "+1-214-555-0128",
    //     linkedin: "linkedin.com/in/sanjay-iyer-ti",
    //     achievements: [
    //         "Semiconductor innovation award",
    //         "5G technology pioneer",
    //         "IoT systems architect"
    //     ],
    //     currentLocation: "Dallas, Texas, USA"
    // },
        
    // // Canada
    // { 
    //     lat: 43.6532, 
    //     lng: -79.3832, 
    //     name: "Ravi Patel", 
    //     year: "2016", 
    //     city: "Toronto", 
    //     district: "Toronto Division", 
    //     state: "Ontario", 
    //     country: "Canada",
    //     department: "Computer Science", 
    //     degree: "B.Tech",
    //     village: "Downtown Toronto",
    //     pincode: "M5V 2T6",
    //     company: "Shopify Inc.",
    //     designation: "Senior Software Engineer",
    //     industry: "E-commerce Technology",
    //     experience: "8 years",
    //     email: "ravi.patel@email.com",
    //     phone: "+1-416-555-0123",
    //     linkedin: "linkedin.com/in/ravi-patel-cs",
    //     achievements: [
    //         "Led development of new payment gateway integration",
    //         "Mentor for Canadian Indian Students Association",
    //         "Published research on distributed systems"
    //     ],
    //     currentLocation: "Toronto, Ontario, Canada"
    // },
    // { 
    //     lat: 43.660, 
    //     lng: -79.380, 
    //     name: "Sophie Martin", 
    //     year: "2020", 
    //     city: "Toronto", 
    //     district: "Toronto Division", 
    //     state: "Ontario", 
    //     country: "Canada",
    //     department: "Electronics", 
    //     degree: "B.Tech",
    //     village: "North York",
    //     pincode: "M2N 1T1",
    //     company: "BlackBerry Limited",
    //     designation: "Hardware Engineer",
    //     industry: "Mobile Technology",
    //     experience: "4 years",
    //     email: "sophie.martin@email.com",
    //     phone: "+1-416-555-0124",
    //     linkedin: "linkedin.com/in/sophie-martin-ece",
    //     achievements: [
    //         "Designed cybersecurity solutions for IoT devices",
    //         "Fluent in English and French",
    //         "IEEE Young Professional Award recipient"
    //     ],
    //     currentLocation: "Toronto, Ontario, Canada"
    // },
    // { 
    //     lat: 49.2827, 
    //     lng: -123.1207, 
    //     name: "Deepika Shah", 
    //     year: "2018", 
    //     city: "Vancouver", 
    //     district: "Metro Vancouver", 
    //     state: "British Columbia", 
    //     country: "Canada",
    //     department: "Information Technology", 
    //     degree: "B.Tech",
    //     village: "Richmond",
    //     pincode: "V6X 2C7",
    //     company: "Microsoft Canada",
    //     designation: "Cloud Solutions Architect",
    //     industry: "Cloud Computing",
    //     experience: "6 years",
    //     email: "deepika.shah@email.com",
    //     phone: "+1-604-555-0125",
    //     linkedin: "linkedin.com/in/deepika-shah-it",
    //     achievements: [
    //         "Led Azure migration projects for Fortune 500 companies",
    //         "Certified Azure Solutions Architect Expert",
    //         "Speaker at tech conferences across Canada"
    //     ],
    //     currentLocation: "Vancouver, British Columbia, Canada"
    // },
    // { 
    //     lat: 45.5017, 
    //     lng: -73.5673, 
    //     name: "Alex Dubois", 
    //     year: "2019", 
    //     city: "Montreal", 
    //     district: "Montreal Division", 
    //     state: "Quebec", 
    //     country: "Canada",
    //     department: "Mechanical", 
    //     degree: "B.Tech",
    //     village: "Plateau-Mont-Royal",
    //     pincode: "H2X 3Y7",
    //     company: "Bombardier Inc.",
    //     designation: "Aerospace Engineer",
    //     industry: "Aerospace & Transportation",
    //     experience: "5 years",
    //     email: "alex.dubois@email.com",
    //     phone: "+1-514-555-0126",
    //     linkedin: "linkedin.com/in/alex-dubois-mech",
    //     achievements: [
    //         "Designed avionics systems for commercial aircraft",
    //         "Bilingual engineering professional (English/French)",
    //         "Professional Engineers Ontario (PEO) member"
    //     ],
    //     currentLocation: "Montreal, Quebec, Canada"
    // },
        
    // // United Kingdom
    // { 
    //     lat: 51.5074, 
    //     lng: -0.1278, 
    //     name: "Nikhil Sharma", 
    //     year: "2017", 
    //     city: "London", 
    //     district: "Greater London", 
    //     state: "England", 
    //     country: "United Kingdom",
    //     department: "Computer Science", 
    //     degree: "B.Tech",
    //     village: "Canary Wharf",
    //     pincode: "E14 5AB",
    //     company: "Barclays Bank",
    //     designation: "Senior Software Developer",
    //     industry: "Financial Technology",
    //     experience: "7 years",
    //     email: "nikhil.sharma@email.com",
    //     phone: "+44-20-7946-0127",
    //     linkedin: "linkedin.com/in/nikhil-sharma-cs",
    //     achievements: [
    //         "Built high-frequency trading systems",
    //         "Expert in blockchain and cryptocurrency",
    //         "British Computer Society (BCS) member"
    //     ],
    //     currentLocation: "London, England, UK"
    // },
    // { 
    //     lat: 51.510, 
    //     lng: -0.120, 
    //     name: "Charlotte Williams", 
    //     year: "2015", 
    //     city: "London", 
    //     district: "Greater London", 
    //     state: "England", 
    //     country: "United Kingdom",
    //     department: "Civil", 
    //     degree: "B.Tech",
    //     village: "Westminster",
    //     pincode: "SW1A 1AA",
    //     company: "Arup Group",
    //     designation: "Principal Structural Engineer",
    //     industry: "Civil Engineering Consulting",
    //     experience: "9 years",
    //     email: "charlotte.williams@email.com",
    //     phone: "+44-20-7636-1531",
    //     linkedin: "linkedin.com/in/charlotte-williams-civil",
    //     achievements: [
    //         "Designed sustainable infrastructure for smart cities",
    //         "Chartered Engineer (CEng) with ICE",
    //         "Led major infrastructure projects across Europe"
    //     ],
    //     currentLocation: "London, England, UK"
    // },
    // { 
    //     lat: 53.4808, 
    //     lng: -2.2426, 
    //     name: "Aarav Singh", 
    //     year: "2019", 
    //     city: "Manchester", 
    //     district: "Greater Manchester", 
    //     state: "England", 
    //     country: "United Kingdom",
    //     department: "Electronics", 
    //     degree: "B.Tech",
    //     village: "City Centre",
    //     pincode: "M1 1AA",
    //     company: "ARM Holdings",
    //     designation: "Hardware Design Engineer",
    //     industry: "Semiconductor Technology",
    //     experience: "5 years",
    //     email: "aarav.singh@email.com",
    //     phone: "+44-161-555-0128",
    //     linkedin: "linkedin.com/in/aarav-singh-ece",
    //     achievements: [
    //         "Designed next-generation ARM processors",
    //         "Expert in low-power embedded systems",
    //         "Institution of Engineering and Technology (IET) member"
    //     ],
    //     currentLocation: "Manchester, England, UK"
    // },
    // { 
    //     lat: 55.9533, 
    //     lng: -3.1883, 
    //     name: "Ishaan Gupta", 
    //     year: "2016", 
    //     city: "Edinburgh", 
    //     district: "City of Edinburgh", 
    //     state: "Scotland", 
    //     country: "United Kingdom",
    //     department: "Mechanical", 
    //     degree: "B.Tech",
    //     village: "Old Town",
    //     pincode: "EH1 2NG",
    //     company: "Rolls-Royce Holdings",
    //     designation: "Principal Aerospace Engineer",
    //     industry: "Aerospace Manufacturing",
    //     experience: "8 years",
    //     email: "ishaan.gupta@email.com",
    //     phone: "+44-131-555-0129",
    //     linkedin: "linkedin.com/in/ishaan-gupta-aero",
    //     achievements: [
    //         "Led next-generation jet engine design team",
    //         "Chartered Engineer (CEng) certification",
    //         "Expert in advanced materials and propulsion systems"
    //     ],
    //     currentLocation: "Edinburgh, Scotland, UK"
    // },
        
    // // Australia
    // { 
    //     lat: -33.8688, 
    //     lng: 151.2093, 
    //     name: "Karthik Reddy", 
    //     year: "2018", 
    //     city: "Sydney", 
    //     district: "Sydney Metropolitan", 
    //     state: "New South Wales", 
    //     country: "Australia",
    //     department: "Information Technology", 
    //     degree: "B.Tech",
    //     village: "CBD",
    //     pincode: "2000",
    //     company: "Atlassian",
    //     designation: "Senior Software Engineer",
    //     industry: "Software Development Tools",
    //     experience: "6 years",
    //     email: "karthik.reddy@email.com",
    //     phone: "+61-2-8555-0130",
    //     linkedin: "linkedin.com/in/karthik-reddy-it",
    //     achievements: [
    //         "Architect of Jira's new workflow engine",
    //         "Speaker at tech conferences across APAC",
    //         "Mentor for Indian IT professionals in Australia"
    //     ],
    //     currentLocation: "Sydney, New South Wales, Australia"
    // },
    // { 
    //     lat: -33.870, 
    //     lng: 151.210, 
    //     name: "Olivia Johnson", 
    //     year: "2017", 
    //     city: "Sydney", 
    //     district: "Sydney Metropolitan", 
    //     state: "New South Wales", 
    //     country: "Australia",
    //     department: "Environmental", 
    //     degree: "B.Tech",
    //     village: "Bondi Junction",
    //     pincode: "2022",
    //     company: "AECOM",
    //     designation: "Environmental Engineer",
    //     industry: "Environmental Consulting",
    //     experience: "7 years",
    //     email: "olivia.johnson@email.com",
    //     phone: "+61-2-8907-9000",
    //     linkedin: "linkedin.com/in/olivia-johnson-env",
    //     achievements: [
    //         "Led sustainable development projects across Australia",
    //         "Expert in renewable energy systems",
    //         "Engineers Australia CPEng certification"
    //     ],
    //     currentLocation: "Sydney, New South Wales, Australia"
    // },
    // { 
    //     lat: -37.8136, 
    //     lng: 144.9631, 
    //     name: "Ananya Nair", 
    //     year: "2020", 
    //     city: "Melbourne", 
    //     district: "Melbourne Metropolitan", 
    //     state: "Victoria", 
    //     country: "Australia",
    //     department: "Biotechnology", 
    //     degree: "B.Tech",
    //     village: "South Yarra",
    //     pincode: "3141",
    //     company: "CSL Limited",
    //     designation: "Bioprocess Engineer",
    //     industry: "Biopharmaceuticals",
    //     experience: "4 years",
    //     email: "ananya.nair@email.com",
    //     phone: "+61-3-9555-0131",
    //     linkedin: "linkedin.com/in/ananya-nair-biotech",
    //     achievements: [
    //         "Developed novel vaccine manufacturing processes",
    //         "Published in top-tier biotechnology journals",
    //         "Australian Academy of Science Early Career Researcher"
    //     ],
    //     currentLocation: "Melbourne, Victoria, Australia"
    // },
    // { 
    //     lat: -31.9505, 
    //     lng: 115.8605, 
    //     name: "Daniel Lee", 
    //     year: "2019", 
    //     city: "Perth", 
    //     district: "Perth Metropolitan", 
    //     state: "Western Australia", 
    //     country: "Australia",
    //     department: "Mining", 
    //     degree: "B.Tech",
    //     village: "Perth CBD",
    //     pincode: "6000",
    //     company: "BHP Group",
    //     designation: "Mining Engineer",
    //     industry: "Mining & Resources",
    //     experience: "5 years",
    //     email: "daniel.lee@email.com",
    //     phone: "+61-8-9333-8000",
    //     linkedin: "linkedin.com/in/daniel-lee-mining",
    //     achievements: [
    //         "Optimized mineral extraction processes",
    //         "Expert in sustainable mining practices",
    //         "AusIMM (Australasian Institute of Mining and Metallurgy) member"
    //     ],
    //     currentLocation: "Perth, Western Australia, Australia"
    // },
        
    // // Germany
    // { 
    //     lat: 52.5200, 
    //     lng: 13.4050, 
    //     name: "Rohan Das", 
    //     year: "2016", 
    //     city: "Berlin", 
    //     district: "Berlin", 
    //     state: "Berlin", 
    //     country: "Germany",
    //     department: "Computer Science", 
    //     degree: "B.Tech",
    //     village: "Mitte",
    //     pincode: "10117",
    //     company: "SAP SE",
    //     designation: "Principal Software Architect",
    //     industry: "Enterprise Software",
    //     experience: "8 years",
    //     email: "rohan.das@email.com",
    //     phone: "+49-30-555-0132",
    //     linkedin: "linkedin.com/in/rohan-das-cs",
    //     achievements: [
    //         "Led cloud transformation initiatives for Fortune 500 clients",
    //         "Expert in AI and machine learning applications",
    //         "Fluent in German, English, and Hindi"
    //     ],
    //     currentLocation: "Berlin, Germany"
    // },
    // { 
    //     lat: 48.1351, 
    //     lng: 11.5820, 
    //     name: "Anna Mueller", 
    //     year: "2018", 
    //     city: "Munich", 
    //     district: "Munich", 
    //     state: "Bavaria", 
    //     country: "Germany",
    //     department: "Automotive", 
    //     degree: "B.Tech",
    //     village: "Schwabing",
    //     pincode: "80801",
    //     company: "BMW Group",
    //     designation: "Electric Vehicle Engineer",
    //     industry: "Automotive Manufacturing",
    //     experience: "6 years",
    //     email: "anna.mueller@email.com",
    //     phone: "+49-89-555-0133",
    //     linkedin: "linkedin.com/in/anna-mueller-auto",
    //     achievements: [
    //         "Led battery management system development for BMW iX",
    //         "Expert in electric vehicle technology and sustainability",
    //         "VDI (Association of German Engineers) member"
    //     ],
    //     currentLocation: "Munich, Bavaria, Germany"
    // },
    // { 
    //     lat: 50.1109, 
    //     lng: 8.6821, 
    //     name: "Vikash Jain", 
    //     year: "2017", 
    //     city: "Frankfurt", 
    //     district: "Frankfurt", 
    //     state: "Hesse", 
    //     country: "Germany",
    //     department: "Financial Engineering", 
    //     degree: "B.Tech",
    //     village: "Westend",
    //     pincode: "60325",
    //     company: "Deutsche Bank",
    //     designation: "Quantitative Analyst",
    //     industry: "Investment Banking",
    //     experience: "7 years",
    //     email: "vikash.jain@email.com",
    //     phone: "+49-69-555-0134",
    //     linkedin: "linkedin.com/in/vikash-jain-quant",
    //     achievements: [
    //         "Developed algorithmic trading strategies",
    //         "Expert in financial risk modeling and derivatives",
    //         "CFA Charter holder and FRM certified"
    //     ],
    //     currentLocation: "Frankfurt, Hesse, Germany"
    // },
        
    // // Singapore
    // { 
    //     lat: 1.3521, 
    //     lng: 103.8198, 
    //     name: "Shreya Agarwal", 
    //     year: "2019", 
    //     city: "Singapore", 
    //     district: "Central Region", 
    //     state: "Singapore", 
    //     country: "Singapore",
    //     department: "Computer Science", 
    //     degree: "B.Tech",
    //     village: "Marina Bay",
    //     pincode: "018956",
    //     company: "Grab Holdings",
    //     designation: "Machine Learning Engineer",
    //     industry: "Ride-hailing & Fintech",
    //     experience: "5 years",
    //     email: "shreya.agarwal@email.com",
    //     phone: "+65-6555-0135",
    //     linkedin: "linkedin.com/in/shreya-agarwal-ml",
    //     achievements: [
    //         "Built recommendation systems for Grab services",
    //         "Expert in Southeast Asian market dynamics",
    //         "Speaker at AI/ML conferences in ASEAN"
    //     ],
    //     currentLocation: "Singapore"
    // },
    // { 
    //     lat: 1.355, 
    //     lng: 103.820, 
    //     name: "Wei Ming Tan", 
    //     year: "2020", 
    //     city: "Singapore", 
    //     district: "Central Region", 
    //     state: "Singapore", 
    //     country: "Singapore",
    //     department: "Electronics", 
    //     degree: "B.Tech",
    //     village: "Orchard",
    //     pincode: "238872",
    //     company: "MediaTek Singapore",
    //     designation: "Chip Design Engineer",
    //     industry: "Semiconductor Technology",
    //     experience: "4 years",
    //     email: "weiming.tan@email.com",
    //     phone: "+65-6555-0136",
    //     linkedin: "linkedin.com/in/weiming-tan-ece",
    //     achievements: [
    //         "Designed 5G chipsets for mobile devices",
    //         "Expert in RF and wireless communication",
    //         "IEEE Singapore Section Young Professional"
    //     ],
    //     currentLocation: "Singapore"
    // },
        
    // // UAE
    // { 
    //     lat: 25.2048, 
    //     lng: 55.2708, 
    //     name: "Amit Kapoor", 
    //     year: "2015", 
    //     city: "Dubai", 
    //     district: "Dubai", 
    //     state: "Dubai", 
    //     country: "United Arab Emirates",
    //     department: "Civil", 
    //     degree: "B.Tech",
    //     village: "Business Bay",
    //     pincode: "00000",
    //     company: "Emaar Properties",
    //     designation: "Senior Project Manager",
    //     industry: "Real Estate Development",
    //     experience: "9 years",
    //     email: "amit.kapoor@email.com",
    //     phone: "+971-4-555-0137",
    //     linkedin: "linkedin.com/in/amit-kapoor-civil",
    //     achievements: [
    //         "Managed construction of iconic Dubai landmarks",
    //         "Expert in mega-project management",
    //         "PMP certified and LEED accredited professional"
    //     ],
    //     currentLocation: "Dubai, UAE"
    // },
    // { 
    //     lat: 24.4539, 
    //     lng: 54.3773, 
    //     name: "Fatima Al-Zahra", 
    //     year: "2018", 
    //     city: "Abu Dhabi", 
    //     district: "Abu Dhabi", 
    //     state: "Abu Dhabi", 
    //     country: "United Arab Emirates",
    //     department: "Petroleum", 
    //     degree: "B.Tech",
    //     village: "Corniche",
    //     pincode: "00000",
    //     company: "ADNOC Group",
    //     designation: "Petroleum Engineer",
    //     industry: "Oil & Gas",
    //     experience: "6 years",
    //     email: "fatima.alzahra@email.com",
    //     phone: "+971-2-555-0138",
    //     linkedin: "linkedin.com/in/fatima-alzahra-petro",
    //     achievements: [
    //         "Optimized oil extraction processes in offshore fields",
    //         "Expert in enhanced oil recovery techniques",
    //         "Society of Petroleum Engineers (SPE) member"
    //     ],
    //     currentLocation: "Abu Dhabi, UAE"
    // },
        
    // // Japan
    // { 
    //     lat: 35.6762, 
    //     lng: 139.6503, 
    //     name: "Haruto Yamada", 
    //     year: "2017", 
    //     city: "Tokyo", 
    //     district: "Tokyo", 
    //     state: "Tokyo", 
    //     country: "Japan",
    //     department: "Electronics", 
    //     degree: "B.Tech",
    //     village: "Shibuya",
    //     pincode: "150-0002",
    //     company: "Sony Corporation",
    //     designation: "Hardware Engineer",
    //     industry: "Consumer Electronics",
    //     experience: "7 years",
    //     email: "haruto.yamada@email.com",
    //     phone: "+81-3-5555-0139",
    //     linkedin: "linkedin.com/in/haruto-yamada-ece",
    //     achievements: [
    //         "Developed next-generation camera sensor technology",
    //         "Fluent in Japanese and English",
    //         "JSPE (Japan Society for Precision Engineering) member"
    //     ],
    //     currentLocation: "Tokyo, Japan"
    // },
    // { 
    //     lat: 34.6937, 
    //     lng: 135.5023, 
    //     name: "Sakura Tanaka", 
    //     year: "2019", 
    //     city: "Osaka", 
    //     district: "Osaka", 
    //     state: "Osaka", 
    //     country: "Japan",
    //     department: "Mechanical", 
    //     degree: "B.Tech",
    //     village: "Namba",
    //     pincode: "542-0076",
    //     company: "Panasonic Corporation",
    //     designation: "Robotics Engineer",
    //     industry: "Industrial Automation",
    //     experience: "5 years",
    //     email: "sakura.tanaka@email.com",
    //     phone: "+81-6-6555-0140",
    //     linkedin: "linkedin.com/in/sakura-tanaka-mech",
    //     achievements: [
    //         "Designed advanced manufacturing robots",
    //         "Expert in AI-powered automation systems",
    //         "Japan Society of Mechanical Engineers (JSME) member"
    //     ],
    //     currentLocation: "Osaka, Japan"
    // },
        
    // // South Korea
    // { 
    //     lat: 37.5665, 
    //     lng: 126.9780, 
    //     name: "Min-jun Kim", 
    //     year: "2020", 
    //     city: "Seoul", 
    //     district: "Seoul", 
    //     state: "Seoul", 
    //     country: "South Korea",
    //     department: "Electronics", 
    //     degree: "B.Tech",
    //     village: "Gangnam",
    //     pincode: "06292",
    //     company: "Samsung Electronics",
    //     designation: "Senior Hardware Engineer",
    //     industry: "Consumer Electronics",
    //     experience: "4 years",
    //     email: "minjun.kim@samsung.com",
    //     phone: "+82-2-555-0141",
    //     linkedin: "linkedin.com/in/minjun-kim-samsung",
    //     achievements: [
    //         "Led development of Galaxy S series components",
    //         "Expert in mobile device architecture",
    //         "Korean Institute of Electronics Engineers member"
    //     ],
    //     currentLocation: "Seoul, South Korea"
    // },
        
    // // France
    // { 
    //     lat: 48.8566, 
    //     lng: 2.3522, 
    //     name: "Pierre Dubois", 
    //     year: "2016", 
    //     city: "Paris", 
    //     district: "Paris", 
    //     state: "Île-de-France", 
    //     country: "France",
    //     department: "Aerospace", 
    //     degree: "B.Tech",
    //     village: "16th Arrondissement",
    //     pincode: "75016",
    //     company: "Airbus Group",
    //     designation: "Aerospace Systems Engineer",
    //     industry: "Aerospace Manufacturing",
    //     experience: "8 years",
    //     email: "pierre.dubois@airbus.com",
    //     phone: "+33-1-555-0142",
    //     linkedin: "linkedin.com/in/pierre-dubois-airbus",
    //     achievements: [
    //         "Contributed to A350 aircraft systems design",
    //         "Expert in avionics and flight control systems",
    //         "Fluent in French, English, and German"
    //     ],
    //     currentLocation: "Paris, France"
    // },
    // { 
    //     lat: 43.2965, 
    //     lng: 5.3698, 
    //     name: "Aditi Kulkarni", 
    //     year: "2018", 
    //     city: "Marseille", 
    //     district: "Bouches-du-Rhône", 
    //     state: "Provence-Alpes-Côte d'Azur", 
    //     country: "France",
    //     department: "Environmental Engineering", 
    //     degree: "B.Tech",
    //     village: "Vieux-Port",
    //     pincode: "13001",
    //     company: "Veolia Environment",
    //     designation: "Environmental Solutions Engineer",
    //     industry: "Environmental Services",
    //     experience: "6 years",
    //     email: "aditi.kulkarni@veolia.com",
    //     phone: "+33-4-555-0143",
    //     linkedin: "linkedin.com/in/aditi-kulkarni-env",
    //     achievements: [
    //         "Designed sustainable water treatment systems",
    //         "Expert in circular economy solutions",
    //         "Published research on environmental sustainability"
    //     ],
    //     currentLocation: "Marseille, France"
    // },
        
    // // Netherlands
    // { 
    //     lat: 52.3676, 
    //     lng: 4.9041, 
    //     name: "Lars van der Berg", 
    //     year: "2019", 
    //     city: "Amsterdam", 
    //     district: "Amsterdam", 
    //     state: "North Holland", 
    //     country: "Netherlands",
    //     department: "Computer Science", 
    //     degree: "B.Tech",
    //     village: "Centrum",
    //     pincode: "1012",
    //     company: "Booking.com",
    //     designation: "Senior Software Engineer",
    //     industry: "Online Travel Technology",
    //     experience: "5 years",
    //     email: "lars.vandenberg@booking.com",
    //     phone: "+31-20-555-0144",
    //     linkedin: "linkedin.com/in/lars-vandenberg-booking",
    //     achievements: [
    //         "Built scalable booking platform architecture",
    //         "Expert in distributed systems and microservices",
    //         "Fluent in Dutch, English, and German"
    //     ],
    //     currentLocation: "Amsterdam, Netherlands"
    // },
        
    // // Switzerland
    // { 
    //     lat: 47.3769, 
    //     lng: 8.5417, 
    //     name: "Yuki Nakamura", 
    //     year: "2017", 
    //     city: "Zurich", 
    //     district: "Zurich", 
    //     state: "Zurich", 
    //     country: "Switzerland",
    //     department: "Financial Engineering", 
    //     degree: "B.Tech",
    //     village: "Altstadt",
    //     pincode: "8001",
    //     company: "Credit Suisse",
    //     designation: "Quantitative Risk Analyst",
    //     industry: "Investment Banking",
    //     experience: "7 years",
    //     email: "yuki.nakamura@credit-suisse.com",
    //     phone: "+41-44-555-0145",
    //     linkedin: "linkedin.com/in/yuki-nakamura-cs",
    //     achievements: [
    //         "Developed advanced risk modeling frameworks",
    //         "Expert in derivative pricing and portfolio optimization",
    //         "CFA Charter holder and FRM certified"
    //     ],
    //     currentLocation: "Zurich, Switzerland"
    // },
        
    // // Sweden
    // { 
    //     lat: 59.3293, 
    //     lng: 18.0686, 
    //     name: "Erik Andersson", 
    //     year: "2018", 
    //     city: "Stockholm", 
    //     district: "Stockholm", 
    //     state: "Stockholm", 
    //     country: "Sweden",
    //     department: "Software Engineering", 
    //     degree: "B.Tech",
    //     village: "Gamla Stan",
    //     pincode: "11129",
    //     company: "Spotify AB",
    //     designation: "Principal Software Engineer",
    //     industry: "Music Streaming Technology",
    //     experience: "6 years",
    //     email: "erik.andersson@spotify.com",
    //     phone: "+46-8-555-0146",
    //     linkedin: "linkedin.com/in/erik-andersson-spotify",
    //     achievements: [
    //         "Architected Spotify's recommendation engine improvements",
    //         "Expert in machine learning and audio processing",
    //         "Open source contributor and tech conference speaker"
    //     ],
    //     currentLocation: "Stockholm, Sweden"
    // }
    ];
}

// Function to initialize alumni data (automatically fetch from database)
async function initializeAlumniData() {
    if (!isDataLoaded && !isLoading) {
        console.log('🚀 Initializing alumni data system...');
        await fetchAlumniFromDatabase();
    }
    return alumniData;
}

// Function to ensure data is available for map
async function ensureAlumniDataLoaded() {
    if (!isDataLoaded) {
        console.log('📍 Map requested data - ensuring alumni data is loaded...');
        await fetchAlumniFromDatabase();
    }
    return alumniData;
}

// Function to get current alumni data (synchronous)
function getCurrentAlumniData() {
    return alumniData;
}

// Function to get data source statistics
function getDataSourceStats() {
    if (!isDataLoaded) {
        return {
            loaded: false,
            total: 0,
            geocoded: 0,
            direct: 0,
            defaultCoords: 0,
            invalid: 0,
            source: 'none',
            coordinateBreakdown: {}
        };
    }
    
    // Count different coordinate sources
    const breakdown = {
        geocoded: 0,
        direct: 0,
        location_object: 0,
        default: 0,
        default_fallback: 0
    };
    
    alumniData.forEach(alumni => {
        const source = alumni.geocodingSource || 'unknown';
        breakdown[source] = (breakdown[source] || 0) + 1;
    });
    
    const geocoded = breakdown.geocoded || 0;
    const direct = breakdown.direct + breakdown.location_object || 0;
    const defaultCoords = breakdown.default + breakdown.default_fallback || 0;
    
    return {
        loaded: true,
        total: alumniData.length,
        geocoded: geocoded,
        direct: direct,
        defaultCoords: defaultCoords,
        geocodingPercentage: alumniData.length > 0 ? Math.round((geocoded / alumniData.length) * 100) : 0,
        directPercentage: alumniData.length > 0 ? Math.round((direct / alumniData.length) * 100) : 0,
        defaultPercentage: alumniData.length > 0 ? Math.round((defaultCoords / alumniData.length) * 100) : 0,
        coordinateBreakdown: breakdown,
        source: 'database',
        lastUpdated: new Date().toISOString(),
        dataQuality: {
            high: geocoded,
            medium: direct,
            low: defaultCoords
        }
    };
}

// Function to display data source notification with enhanced info
function showDataSourceNotification(type, stats = null) {
    const notification = document.createElement('div');
    
    let message, bgColor, icon;
    
    if (type === 'database_success') {
        bgColor = '#4ecdc4';
        icon = '✅';
        message = stats ? 
            `Database Connected: ${stats.total} alumni loaded (${stats.geocoded} geocoded, ${stats.defaultCoords} default coords)` :
            'Successfully connected to database';
    } else if (type === 'database_error') {
        bgColor = '#ff6b6b';
        icon = '❌';
        message = 'Database connection failed - using fallback data';
    } else {
        bgColor = '#feca57';
        icon = '⚠️';
        message = 'Using fallback static data';
    }
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 10000;
        max-width: 400px;
        font-size: 14px;
        font-weight: 600;
        animation: slideIn 0.3s ease;
    `;
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 18px;">${icon}</span>
            <div>
                <div>${message}</div>
                ${stats ? `<div style="font-size: 12px; opacity: 0.9; margin-top: 5px;">Geocoding: ${stats.geocodingPercentage}% complete</div>` : ''}
            </div>
            <button onclick="this.parentElement.parentElement.remove()" 
                    style="background: transparent; border: none; color: white; font-size: 18px; cursor: pointer; margin-left: auto; padding: 0;">×</button>
        </div>
    `;
    
    // Add CSS animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(notification);
    
    // Auto-remove after 8 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 8000);
}

// Function to check if data is loaded
function isAlumniDataLoaded() {
    return isDataLoaded;
}

// Function to test database coordinate fetching
async function testDatabaseCoordinates() {
    console.log('🧪 Testing database coordinate fetching...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/alumni`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const apiResponse = await response.json();
        const records = apiResponse?.data?.alumni || apiResponse?.alumni || apiResponse;
        if (!Array.isArray(records)) {
            console.warn('⚠️ Unexpected API shape during coordinate test:', apiResponse);
            throw new Error('Unexpected API shape (no alumni array)');
        }
        console.log(`📊 Raw database response: ${records.length} records`);
        
        // Analyze coordinate data in raw response
        const coordinateAnalysis = {
            withCoordinatesObject: 0,
            withDirectLatLng: 0,
            withLatLng: 0,
            withLocationObject: 0,
            withoutCoordinates: 0,
            samples: []
        };
        
    records.slice(0, 10).forEach((alumni, index) => {
            const sample = {
                name: alumni.name,
                coordinates: alumni.coordinates,
                latitude: alumni.latitude,
                longitude: alumni.longitude,
                lat: alumni.lat,
                lng: alumni.lng,
                location: alumni.location
            };
            
            coordinateAnalysis.samples.push(sample);
            
            if (alumni.coordinates?.latitude && alumni.coordinates?.longitude) {
                coordinateAnalysis.withCoordinatesObject++;
            } else if (alumni.latitude && alumni.longitude) {
                coordinateAnalysis.withDirectLatLng++;
            } else if (alumni.lat && alumni.lng) {
                coordinateAnalysis.withLatLng++;
            } else if (alumni.location?.latitude && alumni.location?.longitude) {
                coordinateAnalysis.withLocationObject++;
            } else {
                coordinateAnalysis.withoutCoordinates++;
            }
        });
        
        console.log('📊 Coordinate Analysis:', coordinateAnalysis);
        return coordinateAnalysis;
        
    } catch (error) {
        console.error('❌ Database coordinate test failed:', error);
        return null;
    }
}

// Auto-initialize when script loads
document.addEventListener('DOMContentLoaded', async function() {
    console.log('📊 Alumni Data System: DOM loaded, initializing...');
    await initializeAlumniData();
});

// Also try to initialize immediately if DOM is already ready
if (document.readyState === 'loading') {
    // DOM is still loading
    document.addEventListener('DOMContentLoaded', async function() {
        await initializeAlumniData();
    });
} else {
    // DOM already loaded
    initializeAlumniData();
}

// Export functions for global use
window.fetchAlumniFromDatabase = fetchAlumniFromDatabase;
window.refreshAlumniData = refreshAlumniData;
window.ensureAlumniDataLoaded = ensureAlumniDataLoaded;
window.getCurrentAlumniData = getCurrentAlumniData;
window.getDataSourceStats = getDataSourceStats;
window.testDatabaseCoordinates = testDatabaseCoordinates;
window.isAlumniDataLoaded = isAlumniDataLoaded;
window.initializeAlumniData = initializeAlumniData;

// Legacy support - make alumniData globally accessible
Object.defineProperty(window, 'alumniData', {
    get: function() {
        return getCurrentAlumniData();
    }
});

// Export the data for use in other files (Node.js compatibility)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { 
        alumniData, 
        fetchAlumniFromDatabase, 
        refreshAlumniData, 
        ensureAlumniDataLoaded,
        getCurrentAlumniData,
        getDataSourceStats,
        isAlumniDataLoaded,
        initializeAlumniData
    };
}

// === Diagnostics: Coordinate Source Analysis ===
function alumniCoordinateDiagnostics(limit = 20) {
    if (!alumniData.length) {
        console.warn('No alumni data loaded yet. Load data first.');
        return null;
    }
    const summary = alumniData.reduce((acc, a) => {
        acc.total++;
        acc.bySource[a.geocodingSource] = (acc.bySource[a.geocodingSource] || 0) + 1;
        return acc;
    }, { total: 0, bySource: {} });
    summary.percentage = Object.fromEntries(Object.entries(summary.bySource).map(([k,v]) => [k, ((v/summary.total)*100).toFixed(1)+'%']));
    summary.samples = alumniData.slice(0, limit).map(a => ({ name: a.name, lat: a.lat, lng: a.lng, source: a.geocodingSource, fullAddress: a.fullAddress }));
    console.table(summary.samples);
    console.log('Coordinate Summary:', summary);
    window._alumniCoordinateDiagnostics = summary;
    return summary;
}
window.alumniCoordinateDiagnostics = alumniCoordinateDiagnostics;

// Provide filtered views of alumni data for map display
function getFilteredAlumniData(mode = 'all') {
    if (!alumniData || !alumniData.length) return [];
    switch(mode) {
        case 'geocoded':
            return alumniData.filter(a => ['google','geocoded'].includes(a.geocodingSource) && a.lat && a.lng);
        case 'currentLocationOnly':
            return alumniData.filter(a => a.originalRecord && a.originalRecord.currentLocation && a.originalRecord.currentLocation.coordinates && a.originalRecord.currentLocation.coordinates.latitude != null);
        case 'highAccuracy':
            return alumniData.filter(a => a.coordinateAccuracy === 'high');
        case 'nonDefault':
            return alumniData.filter(a => a.geocodingSource !== 'default' && a.geocodingSource !== 'default_fallback');
        default:
            return alumniData;
    }
}
window.getFilteredAlumniData = getFilteredAlumniData;
