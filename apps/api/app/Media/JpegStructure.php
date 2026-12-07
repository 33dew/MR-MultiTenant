<?php

namespace App\Media;

final class JpegStructure
{
    private const int END_OF_IMAGE = 0xD9;

    private const int START_OF_SCAN = 0xDA;

    public static function isComplete(string $bytes): bool
    {
        $length = strlen($bytes);

        if ($length < 4 || ! str_starts_with($bytes, "\xFF\xD8")) {
            return false;
        }

        $offset = 2;

        while ($offset < $length) {
            if ($bytes[$offset] !== "\xFF") {
                return false;
            }

            while ($offset < $length && $bytes[$offset] === "\xFF") {
                $offset++;
            }

            if ($offset >= $length) {
                return false;
            }

            $marker = ord($bytes[$offset]);
            $offset++;

            if ($marker === self::END_OF_IMAGE) {
                return true;
            }

            if ($marker === 0x01 || self::isRestart($marker)) {
                continue;
            }

            if ($offset + 2 > $length) {
                return false;
            }

            $segment = (ord($bytes[$offset]) << 8) | ord($bytes[$offset + 1]);

            if ($segment < 2 || $offset + $segment > $length) {
                return false;
            }

            $offset += $segment;

            if ($marker === self::START_OF_SCAN) {
                $end = self::endOfScan($bytes, $offset, $length);

                if ($end === null) {
                    return false;
                }

                $offset = $end;
            }
        }

        return false;
    }

    private static function endOfScan(string $bytes, int $offset, int $length): ?int
    {
        while (($offset = strpos($bytes, "\xFF", $offset)) !== false && $offset + 1 < $length) {
            $next = ord($bytes[$offset + 1]);

            if ($next === 0xFF) {
                $offset++;

                continue;
            }

            if ($next === 0x00 || self::isRestart($next)) {
                $offset += 2;

                continue;
            }

            return $offset;
        }

        return null;
    }

    private static function isRestart(int $marker): bool
    {
        return $marker >= 0xD0 && $marker <= 0xD7;
    }
}
