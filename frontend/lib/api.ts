const API_BASE_URL = 'http://localhost:3000/api';



// The core API call function
export const callApi = async (endpoint: string, method: string = 'GET', body: any = null) => {
    const headers: HeadersInit = {};
    
    // Don't set Content-Type for FormData, browser does it with boundary
    if (!(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const options: RequestInit = {
        method,
        headers,
        credentials: 'include', // <--- Add this line
    };

    if (body) {
        // Don't stringify FormData
        if (body instanceof FormData) {
            options.body = body;
        } else {
            options.body = JSON.stringify(body);
        }
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

    // Handle No Content response
    if (response.status === 204) {
        return;
    }

    if (!response.ok) {
        let errorMessage = `API Error: ${response.status} - ${response.statusText}`;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
        } else {
            const errorText = await response.text();
            errorMessage = errorText || errorMessage;
        }

        // Special handling for auth errors
        if (response.status === 401 || response.status === 403) {
            return null;
        }
        
        throw new Error(errorMessage);
    }

    const responseData = await response.json();
    return responseData;
};
