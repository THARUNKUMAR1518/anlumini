FROM nginx:alpine

# Remove default site configuration and add our own
RUN rm -f /etc/nginx/conf.d/default.conf

# Copy our nginx server config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy static site contents
COPY . /usr/share/nginx/html

# Expose HTTP port
EXPOSE 80

# Run nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
