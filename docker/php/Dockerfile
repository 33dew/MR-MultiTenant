FROM php:8.5-fpm-alpine

COPY --from=mlocati/php-extension-installer:2 /usr/bin/install-php-extensions /usr/local/bin/
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

RUN apk add --no-cache bash git unzip shadow \
    && install-php-extensions bcmath gd intl opcache pcntl pdo_pgsql redis zip

ARG UID=1000
ARG GID=1000

RUN groupmod -o -g "${GID}" www-data \
    && usermod -o -u "${UID}" -g www-data www-data \
    && mkdir -p /var/www/api /tmp/composer \
    && chown -R www-data:www-data /var/www /tmp/composer

COPY php.ini /usr/local/etc/php/conf.d/zz-app.ini

ENV COMPOSER_HOME=/tmp/composer

WORKDIR /var/www/api

USER www-data

CMD ["php-fpm"]
