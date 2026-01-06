// Netlify Function - Get Data (Fast read from Blob)
// Returns cached data from Netlify Blobs - very fast for all users

import { getStore } from "@netlify/blobs";

export default async (req, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json',
        // Cache in CDN for 1 minute
        'Cache-Control': 'public, max-age=60, s-maxage=60'
    };

    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers });
    }

    try {
        const store = getStore("crypto-data");

        // Try to get cached data
        const data = await store.get("latest", { type: "json" });

        if (data) {
            return new Response(JSON.stringify({
                success: true,
                data: data,
                source: 'cache'
            }), { headers });
        }

        // No cached data yet - return empty with message
        return new Response(JSON.stringify({
            success: false,
            message: 'Data not yet available. Please wait for first update.',
            source: 'empty'
        }), {
            status: 202, // Accepted but not ready
            headers
        });

    } catch (error) {
        console.error('Get data error:', error);
        return new Response(JSON.stringify({
            success: false,
            error: error.message
        }), {
            status: 500,
            headers
        });
    }
};

export const config = {
    path: "/api/data"
};
