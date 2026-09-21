# The site is plain HTML, CSS and JavaScript: there is nothing to build, so the
# image is nginx plus the files in site/.
FROM nginx:1.29-alpine
COPY site/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Runs before nginx starts. Writes /runtime-config.js and the security headers
# from the environment, so this one image serves any environment.
COPY --chmod=755 docker/40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
# Served files are world-readable whatever mode they carried on the build host.
RUN chmod -R a+rX /usr/share/nginx/html && mkdir -p /etc/nginx/xlaunch
EXPOSE 80
