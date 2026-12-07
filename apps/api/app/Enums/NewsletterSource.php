<?php

namespace App\Enums;

enum NewsletterSource: string
{
    case Form = 'form';
    case Checkout = 'checkout';
    case Registration = 'registration';
}
