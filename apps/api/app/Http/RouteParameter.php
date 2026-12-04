<?php

namespace App\Http;

final class RouteParameter
{
    public const string ID = '[1-9][0-9]{0,17}';

    public const string PAGE_SLUG = '[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?';
}
