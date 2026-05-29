const getCallerDetails = () => {
    // Fallback for Firefox or environments without captureStackTrace
    const obj = {};
    if (typeof Error.captureStackTrace === 'function') {
        Error.captureStackTrace(obj, getCallerDetails);
    } else {
        obj.stack = new Error().stack;
    }
    
    const stackLines = obj.stack ? obj.stack.split('\n') : [];
    
    // Iterate forward, skipping the V8 header if present
    const startIndex = stackLines[0]?.startsWith('Error') ? 1 : 0;

    for (let i = startIndex; i < stackLines.length; i++) {
        const line = stackLines[i];
        if (!line) continue;
        
        // 1. Skip internal logger frames & Native/Promise/Preact internals
        if (
            line.includes('getCallerDetails') || 
            line.includes('logger.') || 
            line.includes('Object.info') ||
            line.includes('node_modules') || // Skips preact/wxt internals if bundled
            line.includes('preact')
        ) {
            continue;
        }

        // 2. A more robust regex that grabs the file path and line/col numbers
        // Matches typical browser stack formats like: at Component (file.tsx?v=123:45:6)
        const match = line.match(/(https?:\/\/|chrome-extension:\/\/|moz-extension:\/\/|\/)?([^\s()>]+:\d+:\d+)/);
        
        if (match) {
            // match[2] will contain "filename.tsx:line:col" (stripping the long extension prefix)
            const cleanPath = match[2].split('/').pop(); // Just get the filename + line config
            return `[${cleanPath}]`;
        }
    }
    return '';
};

export const logger = {
    info: console.log.bind(
        console, 
        '%cINFO:', 
        'background: #007bff; color: #fff; padding: 2px 4px; font-weight: bold; border-radius: 2px;'
    ),
    success: console.log.bind(
        console, 
        '%cSUCCESS%c', 
        'background: #28a745; color: #fff; padding: 2px 4px; font-weight: bold; border-radius: 2px;',
        'color: #ff0;' // Your second text styling
    ),
    warning: console.warn.bind(
        console, 
        '%cWARNING%c', 
        'background: #ffc107; color: #212529; padding: 2px 4px; font-weight: bold; border-radius: 2px;',
        'color: #ff0;'
    ),
    error: console.error.bind(
        console, 
        '%cERROR%c', 
        'background: #dc3545; color: #fff; padding: 2px 4px; font-weight: bold; border-radius: 2px;',
        'color: #ff0;'
    )
};