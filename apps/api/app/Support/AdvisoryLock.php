<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

final class AdvisoryLock
{
    public static function forTransaction(string $key): void
    {
        DB::select('SELECT pg_advisory_xact_lock(hashtext(?))', [$key]);
    }
}
