<?php

namespace App\Newsletter;

use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final class NewsletterLinkInvalid extends NotFoundHttpException
{
    public static function make(): self
    {
        return new self(__('newsletter.invalid_link'));
    }
}
