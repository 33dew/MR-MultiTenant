<?php

namespace App\Newsletter;

final class NewsletterUrls
{
    public const string CONFIRM_PATH = '/newsletter/potwierdz';

    public const string UNSUBSCRIBE_PATH = '/newsletter/wypisz';

    public const string ONE_CLICK_UNSUBSCRIBE_PATH = '/newsletter/wypisz/jednym-kliknieciem';

    public static function confirm(string $storeUrl, string $token): string
    {
        return self::build($storeUrl, self::CONFIRM_PATH, $token);
    }

    public static function unsubscribe(string $storeUrl, string $token): string
    {
        return self::build($storeUrl, self::UNSUBSCRIBE_PATH, $token);
    }

    public static function oneClickUnsubscribe(string $storeUrl, string $token): string
    {
        return self::build($storeUrl, self::ONE_CLICK_UNSUBSCRIBE_PATH, $token);
    }

    private static function build(string $storeUrl, string $path, string $token): string
    {
        return rtrim($storeUrl, '/').$path.'?'.http_build_query(['token' => $token]);
    }
}
