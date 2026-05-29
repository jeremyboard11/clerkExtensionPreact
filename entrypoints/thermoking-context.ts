import { logger } from '../utils/logger';
let devThermokingDataUrl = "";
let appSettings: any = {};

function startNetworkInterceptor() {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    // Mock Data Mode
    if (appSettings.mockData) {
        // routes
        fetch(devThermokingDataUrl)
            .then(res => res.json())
            .then(response => {
                logger.info("Loaded mock Thermoking data.");
                window.dispatchEvent(new CustomEvent('THERMOKING_DATA_READY', {
                    detail: { type: 'trailers', response }
                }));
            })
            .catch(err => {
                logger.error("Failed to load mock Thermoking data.", err);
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
            // intercept trailer temp data
            if (this._url && this._url.includes('getData')) {
                try {
                    const response = JSON.parse(this.responseText);
                    
                    window.dispatchEvent(new CustomEvent('THERMOKING_DATA_READY', {
                        detail: { type: 'trailers', response }
                    }));
                    
                    if (appSettings.devMode) {
                        logger.info("Thermoking data intercepted.", response);
                    }
                } catch (e) {
                    //error
                    logger.error("Failed to parse Thermoking data:", this.responseText);
                }
            }
        });

        return originalSend.apply(this, arguments);
    };
}

async function initContext() {
    const scriptTag = document.currentScript || document.querySelector('script[src*="thermoking-context.js"]');
    appSettings = JSON.parse(scriptTag.dataset.appSettings || '{}');
    devThermokingDataUrl = scriptTag.dataset.devThermokingDataUrl;

    startNetworkInterceptor();
}

export default defineUnlistedScript({
  main() {
    initContext();
  },
});