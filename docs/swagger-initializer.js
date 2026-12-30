/* global SwaggerUIBundle */

// Starts the page at /docs. It takes the place of the file with this name in `swagger-ui-dist`.
window.onload = () => {
  document.title = 'Syllabus Admin API';
  SwaggerUIBundle({
    url: './openapi.json',
    dom_id: '#swagger-ui',
    deepLinking: true,
    // A web page cannot set the session cookie. Logging in does, so there is nothing to fill in.
    plugins: [() => ({ wrapComponents: { authorizeBtn: () => () => null } })],
    // The frontend sends this header too. Without it, the server refuses every change.
    requestInterceptor: (request) => {
      const token = /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1];
      if (token) {
        request.headers['X-XSRF-TOKEN'] = token;
      }
      return request;
    },
  });
};
