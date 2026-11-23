import { useState } from "react";
import { Link, useLocation } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import "./styles/Navigation.css";
import IntrestModal from "./IntrestModal";
import { ChevronDown } from "lucide-react";

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const location = useLocation();
  const pathname = location.pathname;

  return (
    <>
      <IntrestModal isVisible={modal}
        onClose={() => setModal(false)} />
      <nav className="nav">
        <div className="nav-left">
          <Link to="/" className="nav-logo" onClick={() => {
            setOpen(false);
          }}>
            <img src="/images/footer-logo.svg" alt="Reliant Housing" />
          </Link>
        </div>

        <div className="nav-center">
          <Link to="/" className={pathname === "/" ? "active-link" : ""}>HOME</Link>
          <Link to="/about" className={pathname === "/about" ? "active-link" : ""}>ABOUT</Link>
          <Link to="/projects" className={pathname === "/projects" ? "active-link" : ""}>PROJECTS</Link>
          <div className="nav-dropdown">
            <span
              className={`nav-dropdown-title ${pathname.startsWith("/blogs") ||
                pathname === "/events"
                ? "active-link"
                : ""
                }`}
            >
              MEDIA <ChevronDown />
            </span>

            <div className="nav-dropdown-menu">
              <Link to="/blogs">Blog</Link>
              <Link to="/events">Events</Link>
            </div>
          </div>

          <div className="nav-dropdown">
            <span
              className={`nav-dropdown-title ${pathname === "/form/customer-inquiry" ||
                pathname === "/form/vendor-registration" ||
                pathname === "/form/channel-partner-registration"
                ? "active-link"
                : ""
                }`}
            >
              FORMS <ChevronDown />
            </span>

            <div className="nav-dropdown-menu">
              <Link to="/form/customer-inquiry">Home Buyer Inquiry Form</Link>
              <Link to="/form/vendor-registration">Vendor Registration Form</Link>
              <Link to="/form/channel-partner-registration">Channel Partner Registration Form</Link>
            </div>
          </div>
          <Link to="/career" className={pathname === "/career" ? "active-link" : ""}>CAREER</Link>
        </div>

        <div className="nav-right">
          <Link to="/contact">
            <div className="nav-cta" >
              Contact Us
            </div>
          </Link>
        </div>

        <button
          className={`nav-hamburger ${open ? "open" : ""}`}
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          <span />
          <span />
          <span />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Link to="/" onClick={() => setOpen(false)}>HOME</Link>
            <Link to="/about" onClick={() => setOpen(false)}>ABOUT</Link>
            <Link to="/projects" onClick={() => setOpen(false)}>PROJECTS</Link>

            {/* MOBILE MEDIA DROPDOWN */}
            <div className="mobile-dropdown">
              <div
                className="mobile-dropdown-title"
                onClick={() => setMediaOpen(!mediaOpen)}
              >
                MEDIA
              </div>

              <AnimatePresence>
                {mediaOpen && (
                  <motion.div
                    className="mobile-dropdown-menu"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <Link to="/blogs" onClick={() => setOpen(false)}>Blog</Link>
                    <Link to="/events" onClick={() => setOpen(false)}>Events</Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mobile-dropdown">
              <div
                className="mobile-dropdown-title"
                onClick={() => setFormOpen(!formOpen)}
              >
                FORMS
              </div>
              <AnimatePresence>
                {formOpen && (
                  <motion.div
                    className="mobile-dropdown-menu"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <Link to="/form/customer-inquiry" onClick={() => setOpen(false)}>Home Buyer Inquiry Form</Link>
                    <Link to="/form/vendor-registration" onClick={() => setOpen(false)}>Vendor Registration Form</Link>
                    <Link to="/form/channel-partner-registration" onClick={() => setOpen(false)}>Channel Partner Registration Form</Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <Link to="/career" onClick={() => setOpen(false)}>CAREER</Link>
            <Link to="/contact">
              <div
                className="mobile-cta"
                onClick={() => {
                  setOpen(false)
                }}
              >
                Contact Us
              </div>
            </Link>
          </motion.div>
        )}
      </AnimatePresence >
    </>
  );
}
