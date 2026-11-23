import { Link } from "react-router";
import "./styles/HeroFooter.css";

export default function HeroFooter() {
    const getFullYear = new Date().getFullYear();

    return (
        <section className="hero-footer">
            <img className="hero-footer-arrow" src="/images/double-arrow.svg" />
            <div className="footer-card">
                <div className="footer-card-item">
                    <div className="footer-left">
                        <div className="footer-address-block">
                            <div className="footer-address-item">
                                <h4 className="footer-address-title">Registered Office</h4>
                                <p className="footer-address-text">
                                    Plot No. 16 B, Scheme 4-S,<br />
                                    New Loha Mandi Road, Harmada-302013,<br />
                                    Jaipur, Rajasthan
                                </p>
                            </div>

                            <div className="footer-address-item">
                                <h4 className="footer-address-title">Corporate Office (Main Operational Office)</h4>
                                <p className="footer-address-text">
                                    Khasra No. 222–225,<br />
                                    Shraddha Homes, Patarkar Colony,<br />
                                    Mansarovar, Jaipur – 302020,<br />
                                    Rajasthan, India.
                                </p>
                            </div>
                        </div>

                        <div className="footer-contact-group">
                            <p className="footer-contact-text">+91 9057833000</p>
                            <p className="footer-email">info@relianthousing.in</p>
                        </div>
                    </div>

                    {/* CENTER */}
                    <div className="footer-center">

                        <h3 className="footer-heading">QUICK LINKS</h3>

                        <div className="footer-links">
                            <ul>
                                <li><Link to="/">HOME</Link></li>
                                <li><Link to="/about">ABOUT</Link></li>
                                <li><Link to="/projects">PROJECTS</Link></li>
                            </ul>

                            <ul>
                                <li><Link to="/events">EVENT</Link></li>
                                <li><Link to="/blogs">BLOG</Link></li>
                                <li><Link to="/contact">CONTACT</Link></li>
                            </ul>

                            <ul>
                                <li><Link to="/legal/privacy">PRIVACY POLICY</Link></li>
                                <li><Link to="/legal/rera">RERA DISCLAIMER</Link></li>
                            </ul>
                        </div>

                        <h4 className="follow-us">FOLLOW US</h4>

                        <div className="social-icons">
                            <Link to="https://www.facebook.com/relianthousing/"><span>
                                <img src="/images/icon/facebook.svg" alt="facebook" />
                            </span></Link>
                            <Link to="http://instagram.com/relianthousing"><span>
                                <img src="/images/icon/instagram.svg" alt="instagram" />
                            </span></Link>
                            <Link to="https://www.linkedin.com/company/relianthousing/"><span>
                                <img src="/images/icon/linkedin.svg" alt="linkedin" />
                            </span></Link>
                            <Link to="https://x.com/reliant_housing"><span>
                                <img src="/images/icon/x.svg" alt="x.com" />
                            </span></Link>
                            <Link to="https://www.youtube.com/@ReliantHousing"><span>
                                <img src="/images/icon/youtube.svg" alt="youtube" />
                            </span></Link>
                            <Link to="https://wa.me/919057833000" target="_blank" rel="noopener noreferrer"><span>
                                <img src="/images/icon/whatsapp.svg" alt="whatsapp" />
                            </span></Link>
                        </div>

                    </div>


                    {/* RIGHT CTA */}
                    <div className="footer-right">
                        <h3 className="footer-cta-title">
                            SAY HELLO TO WHAT'S NEXT
                        </h3>
                        <Link to="/contact" className="footer-inquiry-link">
                            <button className="footer-submit">
                                SEND ENQUIRY
                            </button>
                        </Link>
                    </div>
                </div>
                <div className="footer-bottom">
                    <p>
                        <b>Reliant Housing</b> &copy; {getFullYear} | All rights reserved |
                        Designed & Developed by <a href="http://muftlo.com" target="_blank" rel="noopener noreferrer"><b>MUFTLO</b></a>
                    </p>

                </div>

            </div>
        </section>
    );
}
