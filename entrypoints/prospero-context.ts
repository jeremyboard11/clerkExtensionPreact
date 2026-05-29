import { logger } from '../utils/logger';

let prosperoDevDataUrl = "";
let prosperoDevRouteGroupsStopsVendorsUrl = "";
let prosperoDevTrailersUrl = "";
let appSettings: any = {};

function startNetworkInterceptor() {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    // Mock Data Mode
    if (appSettings.mockData) {
        // routes
        fetch(prosperoDevDataUrl)
            .then(res => res.json())
            .then(response => {
                logger.info("Loaded mock route data.");
                window.dispatchEvent(new CustomEvent('PROSPERO_DATA_READY', {
                    detail: { type: 'listing', response }
                }));
            })
            .catch(err => {
                logger.error("Failed to load mock route data.", err);
            });
    }
    // Live Mode
    XMLHttpRequest.prototype.open = function(method, url) {
        // Store the URL on the XHR object for access in the 'load' event
        this._url = url;
        return originalOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function() {
        this.addEventListener('load', function() {
            
            // intercept trailer data
            if (this._url && this._url.includes('trailer')) {
                try {
                    const response = JSON.parse(this.responseText);
                    
                    window.dispatchEvent(new CustomEvent('PROSPERO_DATA_READY', {
                        detail: { type: 'trailer', response }
                    }));
                    
                    if (appSettings.devMode) {
                        logger.info("Trailer data intercepted.");
                    }
                } catch (e) {
                    logger.error("Failed to parse trailer data:", this.responseText);
                }
            }

            // intercept route data
            if (this._url && this._url.includes('listing')) {
                try {
                    const response = JSON.parse(this.responseText);

                    window.dispatchEvent(new CustomEvent('PROSPERO_DATA_READY', {
                        detail: { type: 'listing', response }
                    }));

                    if (appSettings.devMode) {
                        logger.info("Listing data intercepted.");
                    }
                } catch (e) {
                    logger.error("Failed to parse listing data:", this.responseText);
                }
            }
            
            // intercept route group, stop and vendor data
            if (this._url && this._url.includes('controlName=DispatchBoardTripsFilter&siteId=1080')) {
               try {
                    const response = JSON.parse(this.responseText);

                    window.dispatchEvent(new CustomEvent('PROSPERO_DATA_READY', {
                        detail: { type: 'routeGroupStopVendor', response }
                    }));

                    if (appSettings.devMode) {
                        logger.info("Route group, stop and vendor data intercepted.");
                    }
               } catch (e) {
                    logger.error("Failed to parse route group, stop and vendor data:", this.responseText);
               }
            }
        });

        return originalSend.apply(this, arguments);
    };
}

function initContext() {
  const scriptTag = document.currentScript || document.querySelector('script[src*="prospero-context.js"]');
  
  if (!scriptTag) {
    logger.error("Could not find injected script tag.");
    return;
  }

  try {
    appSettings = JSON.parse(scriptTag.dataset.appSettings || '{}');
  } catch (e) {
    logger.error("Failed to parse appSettings", e);
  }

  prosperoDevDataUrl = scriptTag.dataset.devProsperoDataUrl || "";
  prosperoDevRouteGroupsStopsVendorsUrl = scriptTag.dataset.devProsperoRouteGroupsStopsVendorsUrl || "";
  prosperoDevTrailersUrl = scriptTag.dataset.devProsperoTrailersUrl || "";

  if (appSettings.devMode) {
    logger.info("Prospero context initialized with devMode enabled");
  }

  startNetworkInterceptor();
}

export default defineUnlistedScript({
  main() {
    initContext();
  },
});