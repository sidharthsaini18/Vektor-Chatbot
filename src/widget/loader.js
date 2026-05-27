(function() {
  // Prevent duplicate instantiation
  if (document.getElementById('vektor-chat-iframe')) return;

  // Retrieve configuration from current script tag
  const scriptTag = document.currentScript || (function() {
    const scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  const widgetId = scriptTag.getAttribute('data-widget-id');
  const apiUrl = scriptTag.getAttribute('data-api-url') || 'https://your-supabase-project.supabase.co/functions/v1/chat';
  const widgetUrl = scriptTag.getAttribute('data-widget-url') || window.location.origin;

  if (!widgetId) {
    console.error('Vektor Chat Widget: Missing data-widget-id attribute.');
    return;
  }

  // Create iframe element
  const iframe = document.createElement('iframe');
  iframe.id = 'vektor-chat-iframe';
  iframe.src = `${widgetUrl}/index.html?widgetId=${encodeURIComponent(widgetId)}&apiUrl=${encodeURIComponent(apiUrl)}`;
  
  // Set initial isolated styling (just large enough to fit the trigger button bubble)
  Object.assign(iframe.style, {
    border: 'none',
    position: 'fixed',
    bottom: '0',
    right: '0',
    width: '90px',
    height: '90px',
    zIndex: '999999',
    background: 'transparent',
    overflow: 'hidden',
    transition: 'width 0.2s ease, height 0.2s ease',
  });

  document.body.appendChild(iframe);

  // Global helper API for JWT user authentication handoff
  window.VektorChat = {
    _token: null,
    setToken: function(token) {
      this._token = token;
      // Send immediately if iframe is loaded, or queue it
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'VEKTOR_SET_TOKEN', token: token }, '*');
      }
    }
  };

  // Listen to events from the chatbot inside the iframe
  window.addEventListener('message', function(event) {
    if (event.origin !== new URL(widgetUrl).origin) return;

    const data = event.data;
    if (data && data.type === 'VEKTOR_TOGGLE') {
      if (data.open) {
        // Expand iframe dimensions to fit the full open chatbot window
        iframe.style.width = '420px';
        iframe.style.height = '720px';
      } else {
        // Shrink back to the bubble trigger size so host content remains clickable
        iframe.style.width = '90px';
        iframe.style.height = '90px';
      }
    } else if (data && data.type === 'VEKTOR_READY') {
      // Send the token if it was set prior to load
      if (window.VektorChat._token) {
        iframe.contentWindow.postMessage({ type: 'VEKTOR_SET_TOKEN', token: window.VektorChat._token }, '*');
      }
    }
  });
})();
