import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Car, Users, CheckCircle, ArrowRight } from 'lucide-react';
import Button from '../components/common/Button';
import Card from '../components/common/Card';

const Home = () => {
  const features = [
    {
      icon: Car,
      title: 'Easy Service Booking',
      description: 'Book vehicle services with just a few clicks. Choose from nearby garages.',
    },
    {
      icon: Users,
      title: 'Verified Garages',
      description: 'All garages are verified and approved by our admin team for quality assurance.',
    },
    {
      icon: CheckCircle,
      title: 'Secure OTP Verification',
      description: 'Your service requests are protected with OTP verification for security.',
    },
    {
      icon: Wrench,
      title: 'Multiple Services',
      description: 'From car wash to engine repair, find all vehicle services in one place.',
    },
  ];

  const services = [
    'Vehicle Wash',
    'Engine Repair',
    'Tire Change',
    'Oil Check',
    'Full Checkup',
    'Battery Change',
    'Paint Job',
    'Dent Removal',
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 to-blue-700 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Welcome to FixMate
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100">
              Your Trusted Vehicle Service Management Platform
            </p>
            <p className="text-lg mb-10 text-blue-50 max-w-2xl mx-auto">
              Connect with verified garages, book services instantly, and manage your vehicle maintenance all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth/register">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  Get Started
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Link to="/garage/signup">
                <Button variant="outline" size="lg" className="w-full sm:w-auto bg-white/10 border-white text-white hover:bg-white/20">
                  Register Your Garage
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Why Choose FixMate?
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Experience seamless vehicle service management
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} hover className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-primary-100 dark:bg-primary-900 rounded-full">
                    <feature.icon className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Our Services
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Comprehensive vehicle maintenance and repair services
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {services.map((service, index) => (
              <div
                key={index}
                className="bg-white dark:bg-gray-700 rounded-lg p-6 text-center hover:shadow-lg transition-shadow"
              >
                <CheckCircle className="w-8 h-8 text-primary-600 dark:text-primary-400 mx-auto mb-3" />
                <p className="font-medium text-gray-900 dark:text-white">{service}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of satisfied customers and garage owners on FixMate
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth/register">
              <Button variant="secondary" size="lg">
                Sign Up Now
              </Button>
            </Link>
            <Link to="/auth/login">
              <Button variant="outline" size="lg" className="bg-white/10 border-white text-white hover:bg-white/20">
                Login
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
