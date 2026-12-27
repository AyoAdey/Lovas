import assert from 'node:assert/strict';
import { GOOGLE_REDIRECT, readGoogleCode } from '../src/oauth-callback.ts';
assert.equal(readGoogleCode(GOOGLE_REDIRECT+'?code=valid%2Bcode'),'valid+code');
for (const value of ['https://auth/callback?code=bad','lovas://wrong/callback?code=bad','lovas://auth/other?code=bad','lovas://user@auth/callback?code=bad','lovas://auth/callback?code=x&code=y','lovas://auth/callback?error=access_denied&code=x','lovas://auth/callback?code=x#access_token=y','lovas://auth/callback?code=','lovas://auth/callback']) assert.throws(()=>readGoogleCode(value),value);
console.log('PASS: native PKCE callback validation and error cases');
