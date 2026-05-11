(function registerRuntimeApiResponse(root) {
  root.LangflowVeoRuntimeApiResponse = {
    unwrap(body) {
      return body && typeof body === 'object' && 'data' in body ? body.data : body;
    },
    error(body, fallback) {
      if (body && typeof body === 'object') {
        return body.errorCode || body.message || body.error || fallback;
      }
      return fallback;
    }
  };
})(typeof self !== 'undefined' ? self : window);
