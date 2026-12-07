<?php

namespace App\Enums;

enum NewsletterEventType: string
{
    case Requested = 'requested';
    case Confirmed = 'confirmed';
    case Unsubscribed = 'unsubscribed';
}
