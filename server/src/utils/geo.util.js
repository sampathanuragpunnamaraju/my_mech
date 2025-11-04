// Calculate distance between two coordinates (Haversine formula)
exports.calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
};

// Find nearby garages using geospatial query
exports.findNearbyGarages = async (Garage, longitude, latitude, maxDistance = 5000, filters = {}) => {
  try {
    const garages = await Garage.find({
      status: 'Approved',
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: maxDistance
        }
      },
      ...filters
    }).limit(10);

    return garages.map(garage => {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        garage.location.coordinates[1],
        garage.location.coordinates[0]
      );

      return {
        garage,
        distanceMeters: Math.round(distance),
        distanceKm: (distance / 1000).toFixed(2)
      };
    });
  } catch (error) {
    console.error('Error finding nearby garages:', error);
    throw error;
  }
};

// Validate coordinates
exports.validateCoordinates = (longitude, latitude) => {
  return (
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90
  );
};
