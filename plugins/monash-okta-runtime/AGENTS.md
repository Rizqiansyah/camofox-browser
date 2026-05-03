# Monash Runtime Plugin — Agent Guide

Owns local runtime policy for Akbar's Camofox deployment while keeping upstream core changes minimal.

## Responsibilities
- headed desktop preference / fail-closed policy via `browser:prepareLaunch`
- Camoufox executable/version/locale launch overrides via `browser:launching`
- AU locale/timezone/geolocation defaults via `session:creating`
- humanized click/type behavior via `tab:beforeClick` and `tab:beforeType`

## Non-goals
- no Express route shadowing
- no mutation of private router internals
- no direct `child_process` usage

## Key dependency
This plugin assumes core provides the generic hooks documented in `tests/unit/runtimeCustomizationHooks.test.js`.
