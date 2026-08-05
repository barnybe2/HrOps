// services/document-generator.service.ts
import { api } from '@/lib/api';

export interface TemplateVariable {
  key: string;
  label: string;
  description: string;
  source:
    | 'employee'
    | 'organization'
    | 'document'
    | 'computed'
    | 'compensation'
    | 'position_history'
    | 'user_input';
  field?: string;
  format?: 'date' | 'currency' | 'number' | 'uppercase' | 'lowercase';
  required?: boolean;
  isLoop?: boolean;
  loopKey?: string;
}

export interface DocumentGenerationResult {
  filePath: string;
  fileName: string;
  fingerprint: string;
}

// ========================
// Helper: Parse error from blob response
// ========================
const parseErrorFromBlob = async (data: any): Promise<string> => {
  try {
    let text: string;
    if (data instanceof Blob) {
      text = await data.text();
    } else if (data instanceof ArrayBuffer) {
      text = new TextDecoder().decode(data);
    } else if (typeof data === 'string') {
      text = data;
    } else {
      return 'An unexpected error occurred';
    }

    // Try to parse as JSON
    const parsed = JSON.parse(text);
    return parsed.message || parsed.error || 'An unexpected error occurred';
  } catch {
    return 'An unexpected error occurred';
  }
};

// ========================
// Helper: Check if response is an error (JSON) or actual file
// ========================
const isErrorResponse = (response: any): boolean => {
  const contentType = response.headers?.['content-type'] || '';
  return contentType.includes('application/json');
};

// ========================
// Get available variables for a service type
// ========================
export const getTemplateVariables = async (
  serviceTypeCode: string,
): Promise<TemplateVariable[]> => {
  const response = await api.get(
    `/document-generator/variables/${serviceTypeCode}`,
  );
  return response.data;
};

// ========================
// Generate document for a request (HR Admin)
// ========================
export const generateDocument = async (
  requestId: string,
): Promise<DocumentGenerationResult> => {
  const response = await api.post(
    `/document-generator/generate/${requestId}`,
  );
  return response.data;
};

// ========================
// Download generated document — triggers browser download
// ========================
export const downloadDocument = async (requestId: string): Promise<void> => {
  try {
    const response = await api.get(
      `/document-generator/download/${requestId}`,
      {
        responseType: 'blob',
        // Prevent axios from rejecting on error status codes
        validateStatus: (status) => status < 500,
      },
    );

    // Check if response is an error
    if (response.status !== 200) {
      const errorMessage = await parseErrorFromBlob(response.data);
      throw new Error(errorMessage);
    }

    // Check if we accidentally got JSON back (error response)
    if (isErrorResponse(response)) {
      const errorMessage = await parseErrorFromBlob(response.data);
      throw new Error(errorMessage);
    }

    const blob = new Blob([response.data], { type: 'application/pdf' });

    // Validate blob
    if (blob.size === 0) {
      throw new Error('Downloaded file is empty');
    }

    const url = URL.createObjectURL(blob);

    // Extract filename
    const contentDisposition = response.headers['content-disposition'] as string | undefined;
    let fileName = 'document.pdf';
    if (contentDisposition) {
      const match = contentDisposition.match(
        /filename\*?=['"]?(?:UTF-8'')?([^'";]+)['"]?/i,
      );
      if (match && match[1]) {
        fileName = decodeURIComponent(match[1].replace(/['"]/g, ''));
      } else {
        const simpleMatch = contentDisposition.match(
          /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/,
        );
        if (simpleMatch && simpleMatch[1]) {
          fileName = decodeURIComponent(simpleMatch[1].replace(/['"]/g, ''));
        }
      }
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (error: any) {
    // If it's an Axios error, parse the blob response
    if (error.response?.data) {
      const message = await parseErrorFromBlob(error.response.data);
      throw new Error(message);
    }
    throw error;
  }
};

// ========================
// Get preview blob URL — returns a URL for <iframe>
// ========================
export const getPreviewUrl = async (requestId: string): Promise<string> => {
  try {
    const response = await api.get(
      `/document-generator/preview/${requestId}`,
      {
        responseType: 'blob',
        validateStatus: (status) => status < 500,
      },
    );

    // Check if response is an error
    if (response.status !== 200) {
      const errorMessage = await parseErrorFromBlob(response.data);
      throw new Error(errorMessage);
    }

    // Check if we accidentally got JSON back (error response)
    if (isErrorResponse(response)) {
      const errorMessage = await parseErrorFromBlob(response.data);
      throw new Error(errorMessage);
    }

    const blob = new Blob([response.data], { type: 'application/pdf' });

    if (blob.size === 0) {
      throw new Error('Preview document is empty');
    }

    return URL.createObjectURL(blob);
  } catch (error: any) {
    // If it's an Axios error, parse the blob response
    if (error.response?.data) {
      const message = await parseErrorFromBlob(error.response.data);
      throw new Error(message);
    }
    throw error;
  }
};

// ========================
// Revoke a previously created blob URL
// ========================
export const revokeBlobUrl = (url: string): void => {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

// ========================
// Check if document is ready for preview/download
// ========================
export const isDocumentReady = async (
  requestId: string,
): Promise<boolean> => {
  try {
    const response = await api.get(
      `/document-generator/preview/${requestId}`,
      {
        responseType: 'blob',
        validateStatus: () => true,
      },
    );
    return response.status === 200;
  } catch {
    return false;
  }
};