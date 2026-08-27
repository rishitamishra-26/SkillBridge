import { useEffect, useRef } from "react";

const AuthCaptcha = ({ onToken }) => {
  const containerRef = useRef(null);
  const siteKey = import.meta.env.VITE_CAPTCHA_SITE_KEY;

  useEffect(() => {
    if (!siteKey) return undefined;
    const container = containerRef.current;
    const render = () => { if (window.turnstile && containerRef.current && !containerRef.current.dataset.rendered) { window.turnstile.render(containerRef.current, { sitekey: siteKey, callback: onToken, "expired-callback": () => onToken("") }); containerRef.current.dataset.rendered = "true"; } };
    if (window.turnstile) render();
    else { const script = document.createElement("script"); script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; script.async = true; script.defer = true; script.onload = render; document.head.appendChild(script); }
    return () => { if (container) container.innerHTML = ""; };
  }, [onToken, siteKey]);

  return <div className="auth-captcha"><span>Verify you're human</span>{siteKey ? <div ref={containerRef} /> : <small>CAPTCHA is not configured. Add VITE_CAPTCHA_SITE_KEY to enable authentication.</small>}</div>;
};

export default AuthCaptcha;
