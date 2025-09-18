import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Landing() {
  const [scrollY, setScrollY] = useState(0);
  const [isVisible, setIsVisible] = useState({});

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const observeElement = (id) => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(prev => ({ ...prev, [id]: entry.isIntersecting }));
      },
      { threshold: 0.1 }
    );
    
    const element = document.getElementById(id);
    if (element) observer.observe(element);
    
    return () => {
      if (element) observer.unobserve(element);
    };
  };

  useEffect(() => {
    const cleanups = ['hero', 'features', 'how-it-works', 'solutions'].map(observeElement);
    return () => cleanups.forEach(cleanup => cleanup && cleanup());
  }, []);

  return (
    <div style={{
      fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial',
      color: '#06372b',
      background: '#f0fdf4',
      overflow: 'hidden'
    }}>
      
      {/* Announcement bar with slide animation */}
      <div style={{
        background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
        color: '#064e3b',
        padding: '8px 12px',
        textAlign: 'center',
        fontSize: 13,
        fontWeight: 500,
        transform: scrollY > 50 ? 'translateY(-100%)' : 'translateY(0)',
        transition: 'transform 0.3s ease-in-out',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        boxShadow: '0 2px 10px rgba(6, 55, 43, 0.1)'
      }}>
        ✨ New — FarmGuard now supports drone scheduling & per-plant treatment.{' '}
        <Link 
          to="/dashboard" 
          style={{
            color: '#065f46',
            fontWeight: 700,
            textDecoration: 'none',
            borderBottom: '1px solid transparent',
            transition: 'border-bottom 0.2s ease'
          }}
          onMouseEnter={(e) => e.target.style.borderBottom = '1px solid #065f46'}
          onMouseLeave={(e) => e.target.style.borderBottom = '1px solid transparent'}
        >
          Try demo →
        </Link>
      </div>

      {/* Hero with parallax effect */}
      <section 
        id="hero"
        style={{
          background: `linear-gradient(135deg, #064e3b 0%, #0f766e 50%, #059669 100%)`,
          color: '#ecfdf5',
          padding: '80px 20px',
          position: 'relative',
          overflow: 'hidden',
          minHeight: '80vh',
          display: 'flex',
          alignItems: 'center',
          transform: `translateY(${scrollY * 0.1}px)`,
        }}
      >
        {/* Animated background elements */}
        <div style={{
          position: 'absolute',
          top: '20%',
          right: '10%',
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'rgba(187, 247, 208, 0.1)',
          animation: 'float 6s ease-in-out infinite',
          animationDelay: '0s'
        }} />
        <div style={{
          position: 'absolute',
          bottom: '20%',
          left: '5%',
          width: '150px',
          height: '150px',
          borderRadius: '50%',
          background: 'rgba(187, 247, 208, 0.08)',
          animation: 'float 8s ease-in-out infinite',
          animationDelay: '2s'
        }} />
        
        <div style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          gap: 40,
          alignItems: 'center',
          flexWrap: 'wrap',
          position: 'relative',
          zIndex: 2
        }}>
          <div style={{
            flex: '1 1 420px',
            minWidth: 300,
            transform: isVisible.hero ? 'translateX(0)' : 'translateX(-50px)',
            opacity: isVisible.hero ? 1 : 0,
            transition: 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
            transitionDelay: '0.2s'
          }}>
            <div style={{
              fontSize: 18,
              color: '#bbf7d0',
              fontWeight: 700,
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                animation: 'pulse 2s infinite'
              }} />
              Precision agriculture • sustainable spray
            </div>
            
            <h1 style={{
              fontSize: 48,
              lineHeight: 1.1,
              margin: 0,
              fontWeight: 900,
              background: 'linear-gradient(135deg, #ecfdf5 0%, #bbf7d0 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              marginBottom: 20
            }}>
              FarmGuard — Smart per-plant detection & targeted spraying
            </h1>
            
            <p style={{
              fontSize: 18,
              maxWidth: 640,
              color: 'rgba(236,253,245,0.92)',
              lineHeight: 1.6,
              marginBottom: 32
            }}>
              Detect pests & diseases per plant, visualize hotspots on your field map, and dispatch drones or IoT sprayers to treat only infected plants — saving cost and protecting the land.
            </p>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
              <AnimatedButton 
                to="/dashboard" 
                primary 
                style={{ padding: '16px 32px', fontSize: '16px', fontWeight: 600 }}
              >
                Get Started
              </AnimatedButton>
              <AnimatedButton 
                href="#features" 
                style={{
                  padding: '16px 32px',
                  background: 'rgba(236,253,245,0.1)',
                  border: '2px solid rgba(236,253,245,0.2)',
                  color: '#d1fae5',
                  fontSize: '16px'
                }}
              >
                Learn More
              </AnimatedButton>
            </div>

            <div style={{
              display: 'flex',
              gap: 20,
              flexWrap: 'wrap',
              alignItems: 'center'
            }}>
              {['Trusted by demo growers', 'Works offline', 'No backend required (demo)'].map((text, i) => (
                <div key={i} style={{
                  color: '#d1fae5',
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  opacity: 0.9
                }}>
                  <span style={{
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    background: '#10b981'
                  }} />
                  {text}
                </div>
              ))}
            </div>
          </div>

          <div style={{
            width: 460,
            minWidth: 300,
            background: 'rgba(236, 253, 245, 0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: 20,
            padding: 24,
            color: '#064e3b',
            boxShadow: '0 25px 50px rgba(2,6,23,0.15), 0 0 0 1px rgba(255,255,255,0.1)',
            transform: isVisible.hero ? 'translateX(0) scale(1)' : 'translateX(50px) scale(0.95)',
            opacity: isVisible.hero ? 1 : 0,
            transition: 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
            transitionDelay: '0.4s',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
            <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>
              Live field snapshot (demo)
            </div>
            <div style={{ fontSize: 14, color: '#065f46', marginBottom: 20, opacity: 0.8 }}>
              Open Dashboard to view the demo field and per-plant analysis.
            </div>

            <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
              <StatCard value="120" label="Plants" />
              <StatCard value="24%" label="Infected" color="#ef4444" />
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <AnimatedButton to="/dashboard" primary style={{ flex: 1 }}>
                Open Dashboard
              </AnimatedButton>
              <AnimatedButton to="/drone-order" style={{ flex: 1 }}>
                Order Drone
              </AnimatedButton>
            </div>
          </div>
        </div>
      </section>

      {/* Partners with stagger animation */}
      <section style={{
        maxWidth: 1200,
        margin: '40px auto',
        padding: '24px 20px',
        textAlign: 'center'
      }}>
        <div style={{
          fontWeight: 800,
          color: '#064e3b',
          marginBottom: 20,
          fontSize: 16
        }}>
          Integrations & partners
        </div>
        <div style={{
          display: 'flex',
          gap: 20,
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap'
        }}>
          {['Google Maps', 'DroneAPI', 'SensorCo', 'AgPartner'].map((logo, i) => (
            <div
              key={logo}
              style={{
                ...logoBoxStyle,
                animation: `slideUp 0.6s ease forwards`,
                animationDelay: `${i * 0.1}s`,
                opacity: 0,
                transform: 'translateY(20px)'
              }}
            >
              {logo}
            </div>
          ))}
        </div>
      </section>

      {/* Enhanced Product overview */}
      <section 
        id="features" 
        style={{
          maxWidth: 1200,
          margin: '60px auto',
          padding: '0 20px'
        }}
      >
        <div style={{
          textAlign: 'center',
          marginBottom: 50,
          transform: isVisible.features ? 'translateY(0)' : 'translateY(30px)',
          opacity: isVisible.features ? 1 : 0,
          transition: 'all 0.6s ease'
        }}>
          <h2 style={{ fontSize: 36, color: '#064e3b', marginBottom: 12, fontWeight: 800 }}>
            Platform pillars
          </h2>
          <p style={{ color: '#065f46', fontSize: 18, opacity: 0.8 }}>
            Everything a farmer needs — from scanning to action.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 24,
        }}>
          {[
            { title: "Data collection", desc: "Capture images via drone or smartphone and upload scans.", icon: "📸" },
            { title: "Insights & Analytics", desc: "Per-plant analysis, trends and farm-level KPIs.", icon: "📊" },
            { title: "Decisions & Actions", desc: "Order drones, schedule sprayers, export reports.", icon: "⚙️" }
          ].map((pillar, i) => (
            <EnhancedPillar key={i} {...pillar} delay={i * 0.2} visible={isVisible.features} />
          ))}
        </div>
      </section>

      {/* Enhanced How it works */}
      <section 
        id="how-it-works"
        style={{
          background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
          padding: '60px 20px',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{
          maxWidth: 1000,
          margin: '0 auto',
          position: 'relative',
          zIndex: 2
        }}>
          <div style={{
            textAlign: 'center',
            marginBottom: 40,
            transform: isVisible['how-it-works'] ? 'translateY(0)' : 'translateY(30px)',
            opacity: isVisible['how-it-works'] ? 1 : 0,
            transition: 'all 0.6s ease'
          }}>
            <h2 style={{ color: '#064e3b', fontSize: 32, fontWeight: 800, marginBottom: 12 }}>
              How it works
            </h2>
            <p style={{ color: '#065f46', fontSize: 18 }}>
              A simple 3-step path from scan to spray.
            </p>
          </div>

          <div style={{
            display: 'flex',
            gap: 20,
            justifyContent: 'center',
            flexWrap: 'wrap'
          }}>
            {[
              { num: 1, title: "Connect", text: "Create a field and connect a drone or use your smartphone." },
              { num: 2, title: "Scan", text: "Collect images; AI analyzes each plant." },
              { num: 3, title: "Act", text: "Order a drone or activate targeted sprayer — only infected plants are treated." }
            ].map((step, i) => (
              <EnhancedStep key={i} {...step} delay={i * 0.2} visible={isVisible['how-it-works']} />
            ))}
          </div>
        </div>
      </section>

      {/* Enhanced Solutions */}
      <section 
        id="solutions"
        style={{ maxWidth: 1200, margin: '60px auto', padding: '0 20px' }}
      >
        <div style={{
          textAlign: 'center',
          marginBottom: 40,
          transform: isVisible.solutions ? 'translateY(0)' : 'translateY(30px)',
          opacity: isVisible.solutions ? 1 : 0,
          transition: 'all 0.6s ease'
        }}>
          <h2 style={{ color: '#064e3b', fontSize: 32, fontWeight: 800 }}>Solutions</h2>
        </div>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 20
        }}>
          {[
            { title: "Smallholder Growers", desc: "Low-cost, offline-first workflows." },
            { title: "Agronomists", desc: "Detailed per-plant reports and exportable CSVs." },
            { title: "Agri-enterprise", desc: "Fleet & integration management." }
          ].map((solution, i) => (
            <EnhancedCard key={i} {...solution} delay={i * 0.1} visible={isVisible.solutions} />
          ))}
        </div>
      </section>

      {/* Enhanced CTA */}
      <section style={{
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#043a2c',
        padding: '40px 20px',
        margin: '60px 0',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 20,
          position: 'relative',
          zIndex: 2
        }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 24, marginBottom: 8 }}>
              Ready to spray smarter?
            </div>
            <div style={{ fontSize: 16, opacity: 0.9 }}>
              Start a free demo field or connect your drone today.
            </div>
          </div>
          <AnimatedButton 
            to="/dashboard" 
            style={{
              background: '#fff',
              color: '#064e3b',
              padding: '16px 32px',
              fontWeight: 700,
              fontSize: '16px'
            }}
          >
            Start demo
          </AnimatedButton>
        </div>
      </section>

      {/* Enhanced Footer */}
      <footer style={{
        background: 'linear-gradient(135deg, #022c22 0%, #064e3b 100%)',
        color: '#a7f3d0',
        padding: '40px 20px',
        position: 'relative'
      }}>
        <div style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 40
        }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 12 }}>FarmGuard</div>
            <div style={{ color: '#c7f2df', maxWidth: 300 }}>
              Precision spraying for sustainable farms.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 40 }}>
            <div>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Product</div>
              <div style={{ color: '#c7f2df', lineHeight: 2 }}>
                Dashboard<br/>Analysis<br/>Drone Order
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Company</div>
              <div style={{ color: '#c7f2df', lineHeight: 2 }}>
                About<br/>Contact
              </div>
            </div>
          </div>
        </div>

        <div style={{
          maxWidth: 1200,
          margin: '24px auto 0',
          paddingTop: 24,
          borderTop: '1px solid rgba(167, 243, 208, 0.2)',
          color: '#94a3b8',
          fontSize: 14,
          textAlign: 'center'
        }}>
          © {new Date().getFullYear()} FarmGuard — demo project.
        </div>
      </footer>

      {/* Global styles for animations */}
      <style jsx global>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        @keyframes slideUp {
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeInScale {
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

// Enhanced Components

function AnimatedButton({ to, href, primary, children, style = {}, ...props }) {
  const baseStyle = {
    display: 'inline-block',
    padding: '12px 24px',
    borderRadius: '12px',
    textDecoration: 'none',
    fontWeight: 600,
    fontSize: '14px',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    border: 'none',
    cursor: 'pointer',
    position: 'relative',
    overflow: 'hidden',
    ...style
  };

  const primaryStyle = primary ? {
    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    color: '#fff',
    boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)'
  } : {
    background: 'rgba(255,255,255,0.1)',
    color: 'inherit',
    border: '1px solid rgba(255,255,255,0.2)'
  };

  const handleMouseEnter = (e) => {
    if (primary) {
      e.target.style.transform = 'translateY(-2px)';
      e.target.style.boxShadow = '0 12px 35px rgba(16, 185, 129, 0.4)';
    } else {
      e.target.style.transform = 'translateY(-1px)';
      e.target.style.background = 'rgba(255,255,255,0.15)';
    }
  };

  const handleMouseLeave = (e) => {
    e.target.style.transform = 'translateY(0)';
    if (primary) {
      e.target.style.boxShadow = '0 8px 25px rgba(16, 185, 129, 0.3)';
    } else {
      e.target.style.background = 'rgba(255,255,255,0.1)';
    }
  };

  const finalStyle = { ...baseStyle, ...primaryStyle };

  if (to) {
    return (
      <Link
        to={to}
        style={finalStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        {children}
      </Link>
    );
  }

  return (
    <a
      href={href}
      style={finalStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {children}
    </a>
  );
}

function StatCard({ value, label, color = '#10b981' }) {
  return (
    <div style={{
      flex: 1,
      background: '#fff',
      padding: '16px',
      borderRadius: '12px',
      textAlign: 'center',
      border: '1px solid rgba(6, 55, 43, 0.1)',
      transition: 'transform 0.2s ease',
      cursor: 'default'
    }}
    onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
    onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
    >
      <div style={{ 
        fontSize: 20, 
        fontWeight: 800, 
        color,
        marginBottom: 4
      }}>
        {value}
      </div>
      <div style={{ fontSize: 12, color: '#6b7280' }}>{label}</div>
    </div>
  );
}

function EnhancedPillar({ title, desc, icon, delay, visible }) {
  return (
    <div style={{
      background: '#fff',
      padding: 24,
      borderRadius: 16,
      boxShadow: '0 10px 30px rgba(2,6,23,0.08)',
      border: '1px solid rgba(6, 55, 43, 0.1)',
      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
      transform: visible ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)',
      opacity: visible ? 1 : 0,
      transitionDelay: `${delay}s`,
      cursor: 'default'
    }}
    onMouseEnter={(e) => {
      e.target.style.transform = 'translateY(-5px) scale(1.02)';
      e.target.style.boxShadow = '0 20px 40px rgba(2,6,23,0.12)';
    }}
    onMouseLeave={(e) => {
      e.target.style.transform = 'translateY(0) scale(1)';
      e.target.style.boxShadow = '0 10px 30px rgba(2,6,23,0.08)';
    }}
    >
      <div style={{ fontSize: 28, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontWeight: 800, marginBottom: 12, color: '#064e3b', fontSize: 18 }}>
        {title}
      </div>
      <div style={{ color: '#6b7280', lineHeight: 1.6 }}>{desc}</div>
    </div>
  );
}

function EnhancedStep({ num, title, text, delay, visible }) {
  return (
    <div style={{
      flex: '0 1 300px',
      background: '#fff',
      padding: 24,
      borderRadius: 16,
      textAlign: 'center',
      boxShadow: '0 10px 30px rgba(2,6,23,0.08)',
      border: '1px solid rgba(6, 55, 43, 0.1)',
      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
      transform: visible ? 'translateY(0)' : 'translateY(30px)',
      opacity: visible ? 1 : 0,
      transitionDelay: `${delay}s`,
      position: 'relative',
      cursor: 'default'
    }}
    onMouseEnter={(e) => {
      e.target.style.transform = 'translateY(-3px)';
      e.target.style.boxShadow = '0 15px 35px rgba(2,6,23,0.12)';
    }}
    onMouseLeave={(e) => {
      e.target.style.transform = 'translateY(0)';
      e.target.style.boxShadow = '0 10px 30px rgba(2,6,23,0.08)';
    }}
    >
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 40,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#fff',
        fontWeight: 800,
        fontSize: 18,
        marginBottom: 16
      }}>
        {num}
      </div>
      <div style={{ marginBottom: 12, fontWeight: 700, fontSize: 16 }}>{title}</div>
      <div style={{ color: '#6b7280', lineHeight: 1.5 }}>{text}</div>
    </div>
  );
}

function EnhancedCard({ title, desc, delay, visible }) {
  return (
    <div style={{
      background: '#fff',
      padding: 20,
      borderRadius: 12,
      boxShadow: '0 8px 25px rgba(2,6,23,0.06)',
      border: '1px solid rgba(6, 55, 43, 0.1)',
      transition: 'all 0.3s ease',
      transform: visible ? 'translateY(0)' : 'translateY(20px)',
      opacity: visible ? 1 : 0,
      transitionDelay: `${delay}s`,
      cursor: 'default'
    }}
    onMouseEnter={(e) => {
      e.target.style.transform = 'translateY(-2px)';
      e.target.style.boxShadow = '0 12px 30px rgba(2,6,23,0.1)';
    }}
    onMouseLeave={(e) => {
      e.target.style.transform = 'translateY(0)';
      e.target.style.boxShadow = '0 8px 25px rgba(2,6,23,0.06)';
    }}
    >
      <div style={{ fontWeight: 800, color: '#064e3b', marginBottom: 8, fontSize: 16 }}>
        {title}
      </div>
      <div style={{ color: '#6b7280' }}>{desc}</div>
    </div>
  );
}

const logoBoxStyle = {
  background: 'linear-gradient(135deg, #fff 0%, #f8fafc 100%)',
  padding: '12px 20px',
  borderRadius: 10,
  color: '#064e3b',
  boxShadow: '0 8px 20px rgba(2,6,23,0.06)',
  border: '1px solid rgba(6, 55, 43, 0.1)',
  fontSize: 14,
  minWidth: 110,
  textAlign: 'center',
  fontWeight: 600,
  transition: 'all 0.3s ease',
  cursor: 'default'
};