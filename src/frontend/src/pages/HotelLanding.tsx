import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { authService } from '../services/authService';
import { 
  Bed, ShieldCheck, Mail, Phone, Award, MapPin, Coffee, Wifi, Tv, 
  Sparkles, Star, ArrowRight, UserPlus, LogIn
} from 'lucide-react';

interface PublicRoom {
  id: string;
  roomNumber: string;
  floor: number;
  roomTypeId: string;
  roomTypeName: string;
  pricePerNight: number;
  description: string;
  maxOccupancy: number;
  hasElevatorAccess: boolean;
}

const HotelLanding: React.FC = () => {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(authService.isAuthenticated());
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await api.get<PublicRoom[]>('/publicrooms/rooms');
      setRooms(response.data.slice(0, 3)); // show a preview of 3 rooms on landing
    } catch (err) {
      console.error('Failed to load rooms preview', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookRedirect = () => {
    if (authService.isAuthenticated()) {
      navigate('/client-portal');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-sky-500 selection:text-white pb-20">
      
      {/* Navigation Header bar */}
      <nav className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md fixed top-0 w-full z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500 flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <span>🏨</span> HotelOS Grand Luxe
          </span>

          <div className="flex items-center gap-4">
            {isLoggedIn ? (
              <>
                <button 
                  onClick={() => navigate('/client-portal')}
                  className="px-4 py-1.5 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white rounded-xl text-xs font-bold transition-all"
                >
                  My Client Portal
                </button>
                <button 
                  onClick={() => { authService.logout(); setIsLoggedIn(false); }}
                  className="px-3 py-1.5 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-semibold bg-slate-950/60"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={() => navigate('/login')}
                  className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <LogIn size={13} />
                  <span>Login</span>
                </button>
                <button 
                  onClick={() => navigate('/login')}
                  className="px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-450 hover:to-teal-450 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <UserPlus size={13} />
                  <span>Register</span>
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative h-[600px] flex items-center justify-center overflow-hidden border-b border-slate-900 pt-16">
        <div className="absolute inset-0 bg-cover bg-center filter brightness-[0.2] scale-105" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?q=80&w=2070')" }} />
        
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />

        <div className="relative text-center max-w-3xl px-6 z-10 space-y-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-semibold tracking-wider uppercase">
            <Sparkles size={12} />
            <span>Discover Ultimate Opulence</span>
          </span>
          
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white via-slate-100 to-slate-400">
            A Haven of Luxury & Elegant Comfort
          </h1>
          
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            Welcome to HotelOS Grand Luxe. Immerse yourself in premium world-class design, gourmet kitchens, and intelligent operational excellence.
          </p>

          <div className="pt-4 flex justify-center gap-4">
            <button
              onClick={handleBookRedirect}
              className="px-6 py-3 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold rounded-xl text-sm shadow-xl shadow-sky-500/10 hover:shadow-sky-500/20 transition-all flex items-center gap-2"
            >
              <span>Book Your Suite Now</span>
              <ArrowRight size={16} />
            </button>
            <a
              href="#about"
              className="px-6 py-3 border border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/50 rounded-xl text-sm font-semibold transition-all"
            >
              Explore Details
            </a>
          </div>
        </div>
      </header>

      {/* About The Hotel Section */}
      <section id="about" className="max-w-6xl mx-auto px-6 mt-20 space-y-16">
        
        {/* Intro */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="flex items-center gap-1 text-amber-450">
              {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="currentColor" />)}
              <span className="text-xs text-slate-400 ml-2 font-semibold">5-Star Luxury Rating</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-100">
              Welcome to the Pinnacle of Grand Hospitality
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Located in the heart of the cultural capital, HotelOS Grand Luxe represents a perfect blend of high art, luxury design, and modern technological convenience. Our smart operation ensures guest room services, automated housekeeping logs, and personalized chef kitchens work flawlessly.
            </p>
            <p className="text-slate-400 text-sm leading-relaxed">
              Whether traveling on state affairs or looking for a premium private getaway, our custom suites are fitted with the finest materials and automated digital concierge services.
            </p>

            <div className="grid grid-cols-2 gap-6 pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Award size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-xs">Award Winner</h4>
                  <p className="text-[10px] text-slate-500">Best Luxury Hotel 2025</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sky-500/10 text-sky-400 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MapPin size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-xs">Prime Location</h4>
                  <p className="text-[10px] text-slate-500">Center Business district</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative rounded-3xl overflow-hidden shadow-2xl aspect-[4/3] border border-slate-900">
            <img 
              src="https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1000" 
              alt="Hotel lobby" 
              className="w-full h-full object-cover filter brightness-95"
            />
          </div>
        </div>

        {/* Services & Amenities */}
        <div className="space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h3 className="text-2xl font-extrabold text-slate-100">Premium Hotel Amenities</h3>
            <p className="text-slate-400 text-xs">We provide exceptional premium support and local utilities to all resident guests.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Wifi, title: 'Ultrafast fiber network', desc: 'Complimentary high-speed 1Gbps WiFi connectivity in every private guest room.' },
              { icon: Coffee, title: 'In-Suite Fine Dining', desc: 'Gourmet meal ordering, delivered to your room directly from the primary hotel kitchen.' },
              { icon: Tv, title: 'Modular Media centers', desc: 'Pre-activated premium streaming subscriptions on 4K UHD smart screens.' },
              { icon: ShieldCheck, title: '24/7 Security & Vaults', desc: 'Double biometric safes, secure keycards, and fully active safety parameters.' },
              { icon: Bed, title: 'Custom Premium Linens', desc: 'Organic egyptian cotton bedding configurations for the ultimate sleep.' },
              { icon: Sparkles, title: 'Daily Smart Cleaning', desc: 'State of the art housekeeping and active sanitation logs run by professional staff.' }
            ].map((f, i) => (
              <div key={i} className="glass-panel p-6 rounded-2xl border border-slate-900 space-y-4 hover:border-slate-800 transition-all duration-200">
                <div className="w-10 h-10 bg-sky-500/10 text-sky-400 rounded-xl flex items-center justify-center border border-sky-500/10">
                  <f.icon size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">{f.title}</h4>
                  <p className="text-slate-450 text-[11px] mt-1.5 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Room Previews Grid */}
        <div className="space-y-8 pt-8">
          <div className="flex justify-between items-end border-b border-slate-900 pb-4">
            <div>
              <h3 className="text-2xl font-extrabold text-slate-100">Featured Premium Suites</h3>
              <p className="text-slate-400 text-xs mt-1">A brief preview of our vacancy log. Log in to book and complete transactions.</p>
            </div>
            <button
              onClick={handleBookRedirect}
              className="text-xs text-sky-400 hover:text-sky-300 font-bold flex items-center gap-1.5 group"
            >
              <span>View All Vacancies</span>
              <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
            </div>
          ) : rooms.length === 0 ? (
            <div className="glass-panel p-10 text-center rounded-2xl border border-slate-900">
              <p className="text-slate-450 text-xs">All private suites are currently reserved. Please log in to check the waitlists.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {rooms.map((room) => (
                <div key={room.id} className="glass-panel rounded-2xl border border-slate-900 overflow-hidden flex flex-col group hover:border-slate-800 transition-all duration-200">
                  <div className="h-44 bg-slate-900 overflow-hidden relative">
                    <img 
                      src={
                        room.roomTypeName.toLowerCase().includes('suite') 
                          ? 'https://images.unsplash.com/photo-1582719508461-905c673771fd?q=80&w=1000'
                          : 'https://images.unsplash.com/photo-1611891405120-449a5624792f?q=80&w=1000'
                      } 
                      alt="Suite" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 filter brightness-90"
                    />
                    <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur-md border border-slate-850 px-2.5 py-0.5 rounded-full text-[9px] font-bold text-sky-400 uppercase tracking-wider">
                      {room.roomTypeName}
                    </div>
                  </div>
                  
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-extrabold text-slate-100 text-sm">Room {room.roomNumber}</h4>
                        <span className="text-sm font-bold text-emerald-450">${room.pricePerNight} <span className="text-[9px] text-slate-455 font-normal">/ Night</span></span>
                      </div>
                      <p className="text-slate-450 text-[11px] mt-1.5 leading-relaxed">
                        {room.description || 'Premium comfort suite equipped with automated lighting, temperature parameters, and room services.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-3 border-t border-slate-900">
                      <span>Max occupancy: <strong className="text-slate-300">{room.maxOccupancy} Guests</strong></span>
                      <span>Floor: <strong className="text-slate-300">{room.floor}</strong></span>
                    </div>

                    <button
                      onClick={handleBookRedirect}
                      className="w-full bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-200 font-bold py-2 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5"
                    >
                      <span>Book Suite</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Embedded Portal Access Section */}
        <div className="glass-panel p-8 md:p-12 rounded-3xl border border-slate-900 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-full bg-gradient-to-l from-emerald-500/5 to-transparent rounded-r-3xl pointer-events-none" />
          
          <div className="space-y-3 text-center md:text-left max-w-lg">
            <h3 className="text-2xl font-extrabold text-slate-105">Ready to Secure Your Stay?</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Create your new client account or log in to view our current live vacancies, book instantly, and pay with your card in a secure environment.
            </p>
          </div>

          <div className="flex gap-4 flex-shrink-0">
            {isLoggedIn ? (
              <button
                onClick={() => navigate('/client-portal')}
                className="px-6 py-3 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold rounded-xl text-sm transition-all"
              >
                Access My Client Portal
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold rounded-xl text-sm transition-all"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-450 hover:to-teal-400 text-white font-bold rounded-xl text-sm transition-all"
                >
                  Register Account
                </button>
              </>
            )}
          </div>
        </div>

      </section>

      {/* Guest Footer */}
      <footer className="max-w-6xl mx-auto px-6 mt-28 pt-8 border-t border-slate-900 text-center md:text-left">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <span className="text-sm font-bold text-slate-400">HotelOS Grand Luxe</span>
            <p className="text-[10px] text-slate-550 mt-1">&copy; 2026 HotelOS. All Rights Reserved. Smart Hotel Operating Solutions.</p>
          </div>

          <div className="flex gap-6 text-[10px] text-slate-450 font-semibold">
            <span className="flex items-center gap-1">
              <Phone size={10} className="text-sky-400" />
              <span>+998 71 123 45 67</span>
            </span>
            <span className="flex items-center gap-1">
              <Mail size={10} className="text-sky-400" />
              <span>info@hotelosgrand.com</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HotelLanding;
