import{r as y,_ as N,C as D,a as $,E as Q,o as Tt,F as x,g,d as bt,b as It,i as Z,v as Et,L as I,c as yt,S as At,e as vt}from"./index.esm2017.CTVqfQta.js";const tt="@firebase/installations",B="0.6.18";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const et=1e4,st=`w:${B}`,nt="FIS_v2",Ft="https://firebaseinstallations.googleapis.com/v1",Rt=3600*1e3,Mt="installations",Ot="Installations";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Pt={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},S=new Q(Mt,Ot,Pt);function it(e){return e instanceof x&&e.code.includes("request-failed")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function at({projectId:e}){return`${Ft}/projects/${e}/installations`}function rt(e){return{token:e.token,requestStatus:2,expiresIn:kt(e.expiresIn),creationTime:Date.now()}}async function ot(e,t){const n=(await t.json()).error;return S.create("request-failed",{requestName:e,serverCode:n.code,serverMessage:n.message,serverStatus:n.status})}function ct({apiKey:e}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":e})}function Lt(e,{refreshToken:t}){const s=ct(e);return s.append("Authorization",Nt(t)),s}async function ut(e){const t=await e();return t.status>=500&&t.status<600?e():t}function kt(e){return Number(e.replace("s","000"))}function Nt(e){return`${nt} ${e}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Dt({appConfig:e,heartbeatServiceProvider:t},{fid:s}){const n=at(e),i=ct(e),a=t.getImmediate({optional:!0});if(a){const u=await a.getHeartbeatsHeader();u&&i.append("x-firebase-client",u)}const c={fid:s,authVersion:nt,appId:e.appId,sdkVersion:st},r={method:"POST",headers:i,body:JSON.stringify(c)},o=await ut(()=>fetch(n,r));if(o.ok){const u=await o.json();return{fid:u.fid||s,registrationStatus:2,refreshToken:u.refreshToken,authToken:rt(u.authToken)}}else throw await ot("Create Installation",o)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function lt(e){return new Promise(t=>{setTimeout(t,e)})}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function jt(e){return btoa(String.fromCharCode(...e)).replace(/\+/g,"-").replace(/\//g,"_")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const $t=/^[cdef][\w-]{21}$/,j="";function xt(){try{const e=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(e),e[0]=112+e[0]%16;const s=Bt(e);return $t.test(s)?s:j}catch{return j}}function Bt(e){return jt(e).substr(0,22)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function v(e){return`${e.appName}!${e.appId}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const gt=new Map;function ht(e,t){const s=v(e);ft(s,t),Ut(s,t)}function ft(e,t){const s=gt.get(e);if(s)for(const n of s)n(t)}function Ut(e,t){const s=qt();s&&s.postMessage({key:e,fid:t}),Vt()}let _=null;function qt(){return!_&&"BroadcastChannel"in self&&(_=new BroadcastChannel("[Firebase] FID Change"),_.onmessage=e=>{ft(e.data.key,e.data.fid)}),_}function Vt(){gt.size===0&&_&&(_.close(),_=null)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Kt="firebase-installations-database",zt=1,C="firebase-installations-store";let O=null;function U(){return O||(O=Tt(Kt,zt,{upgrade:(e,t)=>{switch(t){case 0:e.createObjectStore(C)}}})),O}async function A(e,t){const s=v(e),i=(await U()).transaction(C,"readwrite"),a=i.objectStore(C),c=await a.get(s);return await a.put(t,s),await i.done,(!c||c.fid!==t.fid)&&ht(e,t.fid),t}async function dt(e){const t=v(e),n=(await U()).transaction(C,"readwrite");await n.objectStore(C).delete(t),await n.done}async function F(e,t){const s=v(e),i=(await U()).transaction(C,"readwrite"),a=i.objectStore(C),c=await a.get(s),r=t(c);return r===void 0?await a.delete(s):await a.put(r,s),await i.done,r&&(!c||c.fid!==r.fid)&&ht(e,r.fid),r}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function q(e){let t;const s=await F(e.appConfig,n=>{const i=Ht(n),a=Gt(e,i);return t=a.registrationPromise,a.installationEntry});return s.fid===j?{installationEntry:await t}:{installationEntry:s,registrationPromise:t}}function Ht(e){const t=e||{fid:xt(),registrationStatus:0};return mt(t)}function Gt(e,t){if(t.registrationStatus===0){if(!navigator.onLine){const i=Promise.reject(S.create("app-offline"));return{installationEntry:t,registrationPromise:i}}const s={fid:t.fid,registrationStatus:1,registrationTime:Date.now()},n=Wt(e,s);return{installationEntry:s,registrationPromise:n}}else return t.registrationStatus===1?{installationEntry:t,registrationPromise:Jt(e)}:{installationEntry:t}}async function Wt(e,t){try{const s=await Dt(e,t);return A(e.appConfig,s)}catch(s){throw it(s)&&s.customData.serverCode===409?await dt(e.appConfig):await A(e.appConfig,{fid:t.fid,registrationStatus:0}),s}}async function Jt(e){let t=await z(e.appConfig);for(;t.registrationStatus===1;)await lt(100),t=await z(e.appConfig);if(t.registrationStatus===0){const{installationEntry:s,registrationPromise:n}=await q(e);return n||s}return t}function z(e){return F(e,t=>{if(!t)throw S.create("installation-not-found");return mt(t)})}function mt(e){return Xt(e)?{fid:e.fid,registrationStatus:0}:e}function Xt(e){return e.registrationStatus===1&&e.registrationTime+et<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Yt({appConfig:e,heartbeatServiceProvider:t},s){const n=Qt(e,s),i=Lt(e,s),a=t.getImmediate({optional:!0});if(a){const u=await a.getHeartbeatsHeader();u&&i.append("x-firebase-client",u)}const c={installation:{sdkVersion:st,appId:e.appId}},r={method:"POST",headers:i,body:JSON.stringify(c)},o=await ut(()=>fetch(n,r));if(o.ok){const u=await o.json();return rt(u)}else throw await ot("Generate Auth Token",o)}function Qt(e,{fid:t}){return`${at(e)}/${t}/authTokens:generate`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function V(e,t=!1){let s;const n=await F(e.appConfig,a=>{if(!pt(a))throw S.create("not-registered");const c=a.authToken;if(!t&&ee(c))return a;if(c.requestStatus===1)return s=Zt(e,t),a;{if(!navigator.onLine)throw S.create("app-offline");const r=ne(a);return s=te(e,r),r}});return s?await s:n.authToken}async function Zt(e,t){let s=await H(e.appConfig);for(;s.authToken.requestStatus===1;)await lt(100),s=await H(e.appConfig);const n=s.authToken;return n.requestStatus===0?V(e,t):n}function H(e){return F(e,t=>{if(!pt(t))throw S.create("not-registered");const s=t.authToken;return ie(s)?Object.assign(Object.assign({},t),{authToken:{requestStatus:0}}):t})}async function te(e,t){try{const s=await Yt(e,t),n=Object.assign(Object.assign({},t),{authToken:s});return await A(e.appConfig,n),s}catch(s){if(it(s)&&(s.customData.serverCode===401||s.customData.serverCode===404))await dt(e.appConfig);else{const n=Object.assign(Object.assign({},t),{authToken:{requestStatus:0}});await A(e.appConfig,n)}throw s}}function pt(e){return e!==void 0&&e.registrationStatus===2}function ee(e){return e.requestStatus===2&&!se(e)}function se(e){const t=Date.now();return t<e.creationTime||e.creationTime+e.expiresIn<t+Rt}function ne(e){const t={requestStatus:1,requestTime:Date.now()};return Object.assign(Object.assign({},e),{authToken:t})}function ie(e){return e.requestStatus===1&&e.requestTime+et<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ae(e){const t=e,{installationEntry:s,registrationPromise:n}=await q(t);return n?n.catch(console.error):V(t).catch(console.error),s.fid}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function re(e,t=!1){const s=e;return await oe(s),(await V(s,t)).token}async function oe(e){const{registrationPromise:t}=await q(e);t&&await t}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ce(e){if(!e||!e.options)throw P("App Configuration");if(!e.name)throw P("App Name");const t=["projectId","apiKey","appId"];for(const s of t)if(!e.options[s])throw P(s);return{appName:e.name,projectId:e.options.projectId,apiKey:e.options.apiKey,appId:e.options.appId}}function P(e){return S.create("missing-app-config-values",{valueName:e})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const wt="installations",ue="installations-internal",le=e=>{const t=e.getProvider("app").getImmediate(),s=ce(t),n=$(t,"heartbeat");return{app:t,appConfig:s,heartbeatServiceProvider:n,_delete:()=>Promise.resolve()}},ge=e=>{const t=e.getProvider("app").getImmediate(),s=$(t,wt).getImmediate();return{getId:()=>ae(s),getToken:i=>re(s,i)}};function he(){N(new D(wt,le,"PUBLIC")),N(new D(ue,ge,"PRIVATE"))}he();y(tt,B);y(tt,B,"esm2017");const L="@firebase/remote-config",G="0.6.5";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fe{constructor(){this.listeners=[]}addEventListener(t){this.listeners.push(t)}abort(){this.listeners.forEach(t=>t())}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const _t="remote-config",W=100,J=250,X=500;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const de={"already-initialized":"Remote Config already initialized","registration-window":"Undefined window object. This SDK only supports usage in a browser environment.","registration-project-id":"Undefined project identifier. Check Firebase app initialization.","registration-api-key":"Undefined API key. Check Firebase app initialization.","registration-app-id":"Undefined app identifier. Check Firebase app initialization.","storage-open":"Error thrown when opening storage. Original error: {$originalErrorMessage}.","storage-get":"Error thrown when reading from storage. Original error: {$originalErrorMessage}.","storage-set":"Error thrown when writing to storage. Original error: {$originalErrorMessage}.","storage-delete":"Error thrown when deleting from storage. Original error: {$originalErrorMessage}.","fetch-client-network":"Fetch client failed to connect to a network. Check Internet connection. Original error: {$originalErrorMessage}.","fetch-timeout":'The config fetch request timed out.  Configure timeout using "fetchTimeoutMillis" SDK setting.',"fetch-throttle":'The config fetch request timed out while in an exponential backoff state. Configure timeout using "fetchTimeoutMillis" SDK setting. Unix timestamp in milliseconds when fetch request throttling ends: {$throttleEndTimeMillis}.',"fetch-client-parse":"Fetch client could not parse response. Original error: {$originalErrorMessage}.","fetch-status":"Fetch server returned an HTTP error status. HTTP status: {$httpStatus}.","indexed-db-unavailable":"Indexed DB is not supported by current browser","custom-signal-max-allowed-signals":"Setting more than {$maxSignals} custom signals is not supported."},l=new Q("remoteconfig","Remote Config",de);function me(e,t){return e instanceof x&&e.code.indexOf(t)!==-1}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const pe=!1,we="",Y=0,_e=["1","true","t","yes","y","on"];class k{constructor(t,s=we){this._source=t,this._value=s}asString(){return this._value}asBoolean(){return this._source==="static"?pe:_e.indexOf(this._value.toLowerCase())>=0}asNumber(){if(this._source==="static")return Y;let t=Number(this._value);return isNaN(t)&&(t=Y),t}getSource(){return this._source}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Be(e=It(),t={}){var s,n;e=g(e);const i=$(e,_t);if(i.isInitialized()){const c=i.getOptions();if(bt(c,t))return i.getImmediate();throw l.create("already-initialized")}i.initialize({options:t});const a=i.getImmediate();return t.initialFetchResponse&&(a._initializePromise=Promise.all([a._storage.setLastSuccessfulFetchResponse(t.initialFetchResponse),a._storage.setActiveConfigEtag(((s=t.initialFetchResponse)===null||s===void 0?void 0:s.eTag)||""),a._storageCache.setLastSuccessfulFetchTimestampMillis(Date.now()),a._storageCache.setLastFetchStatus("success"),a._storageCache.setActiveConfig(((n=t.initialFetchResponse)===null||n===void 0?void 0:n.config)||{})]).then(),a._isInitializationComplete=!0),a}async function Se(e){const t=g(e),[s,n]=await Promise.all([t._storage.getLastSuccessfulFetchResponse(),t._storage.getActiveConfigEtag()]);return!s||!s.config||!s.eTag||s.eTag===n?!1:(await Promise.all([t._storageCache.setActiveConfig(s.config),t._storage.setActiveConfigEtag(s.eTag)]),!0)}function Ce(e){const t=g(e);return t._initializePromise||(t._initializePromise=t._storageCache.loadFromStorage().then(()=>{t._isInitializationComplete=!0})),t._initializePromise}async function Te(e){const t=g(e),s=new fe;setTimeout(async()=>{s.abort()},t.settings.fetchTimeoutMillis);const n=t._storageCache.getCustomSignals();n&&t._logger.debug(`Fetching config with custom signals: ${JSON.stringify(n)}`);try{await t._client.fetch({cacheMaxAgeMillis:t.settings.minimumFetchIntervalMillis,signal:s,customSignals:n}),await t._storageCache.setLastFetchStatus("success")}catch(i){const a=me(i,"fetch-throttle")?"throttle":"failure";throw await t._storageCache.setLastFetchStatus(a),i}}function Ue(e){const t=g(e);return be(t._storageCache.getActiveConfig(),t.defaultConfig).reduce((s,n)=>(s[n]=R(e,n),s),{})}function qe(e,t){return R(g(e),t).asBoolean()}function Ve(e,t){return R(g(e),t).asNumber()}function Ke(e,t){return R(g(e),t).asString()}function R(e,t){const s=g(e);s._isInitializationComplete||s._logger.debug(`A value was requested for key "${t}" before SDK initialization completed. Await on ensureInitialized if the intent was to get a previously activated value.`);const n=s._storageCache.getActiveConfig();return n&&n[t]!==void 0?new k("remote",n[t]):s.defaultConfig&&s.defaultConfig[t]!==void 0?new k("default",String(s.defaultConfig[t])):(s._logger.debug(`Returning static value for key "${t}". Define a default or remote value if this is unintentional.`),new k("static"))}function ze(e,t){const s=g(e);switch(t){case"debug":s._logger.logLevel=I.DEBUG;break;case"silent":s._logger.logLevel=I.SILENT;break;default:s._logger.logLevel=I.ERROR}}function be(e={},t={}){return Object.keys(Object.assign(Object.assign({},e),t))}async function He(e,t){const s=g(e);if(Object.keys(t).length!==0){for(const n in t){if(n.length>J){s._logger.error(`Custom signal key ${n} is too long, max allowed length is ${J}.`);return}const i=t[n];if(typeof i=="string"&&i.length>X){s._logger.error(`Value supplied for custom signal ${n} is too long, max allowed length is ${X}.`);return}}try{await s._storageCache.setCustomSignals(t)}catch(n){s._logger.error(`Error encountered while setting custom signals: ${n}`)}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ie{constructor(t,s,n,i){this.client=t,this.storage=s,this.storageCache=n,this.logger=i}isCachedDataFresh(t,s){if(!s)return this.logger.debug("Config fetch cache check. Cache unpopulated."),!1;const n=Date.now()-s,i=n<=t;return this.logger.debug(`Config fetch cache check. Cache age millis: ${n}. Cache max age millis (minimumFetchIntervalMillis setting): ${t}. Is cache hit: ${i}.`),i}async fetch(t){const[s,n]=await Promise.all([this.storage.getLastSuccessfulFetchTimestampMillis(),this.storage.getLastSuccessfulFetchResponse()]);if(n&&this.isCachedDataFresh(t.cacheMaxAgeMillis,s))return n;t.eTag=n&&n.eTag;const i=await this.client.fetch(t),a=[this.storageCache.setLastSuccessfulFetchTimestampMillis(Date.now())];return i.status===200&&a.push(this.storage.setLastSuccessfulFetchResponse(i)),await Promise.all(a),i}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ee(e=navigator){return e.languages&&e.languages[0]||e.language}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ye{constructor(t,s,n,i,a,c){this.firebaseInstallations=t,this.sdkVersion=s,this.namespace=n,this.projectId=i,this.apiKey=a,this.appId=c}async fetch(t){const[s,n]=await Promise.all([this.firebaseInstallations.getId(),this.firebaseInstallations.getToken()]),a=`${window.FIREBASE_REMOTE_CONFIG_URL_BASE||"https://firebaseremoteconfig.googleapis.com"}/v1/projects/${this.projectId}/namespaces/${this.namespace}:fetch?key=${this.apiKey}`,c={"Content-Type":"application/json","Content-Encoding":"gzip","If-None-Match":t.eTag||"*"},r={sdk_version:this.sdkVersion,app_instance_id:s,app_instance_id_token:n,app_id:this.appId,language_code:Ee(),custom_signals:t.customSignals},o={method:"POST",headers:c,body:JSON.stringify(r)},u=fetch(a,o),T=new Promise((h,p)=>{t.signal.addEventListener(()=>{const K=new Error("The operation was aborted.");K.name="AbortError",p(K)})});let f;try{await Promise.race([u,T]),f=await u}catch(h){let p="fetch-client-network";throw h?.name==="AbortError"&&(p="fetch-timeout"),l.create(p,{originalErrorMessage:h?.message})}let d=f.status;const M=f.headers.get("ETag")||void 0;let b,m;if(f.status===200){let h;try{h=await f.json()}catch(p){throw l.create("fetch-client-parse",{originalErrorMessage:p?.message})}b=h.entries,m=h.state}if(m==="INSTANCE_STATE_UNSPECIFIED"?d=500:m==="NO_CHANGE"?d=304:(m==="NO_TEMPLATE"||m==="EMPTY_CONFIG")&&(b={}),d!==304&&d!==200)throw l.create("fetch-status",{httpStatus:d});return{status:d,eTag:M,config:b}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ae(e,t){return new Promise((s,n)=>{const i=Math.max(t-Date.now(),0),a=setTimeout(s,i);e.addEventListener(()=>{clearTimeout(a),n(l.create("fetch-throttle",{throttleEndTimeMillis:t}))})})}function ve(e){if(!(e instanceof x)||!e.customData)return!1;const t=Number(e.customData.httpStatus);return t===429||t===500||t===503||t===504}class Fe{constructor(t,s){this.client=t,this.storage=s}async fetch(t){const s=await this.storage.getThrottleMetadata()||{backoffCount:0,throttleEndTimeMillis:Date.now()};return this.attemptFetch(t,s)}async attemptFetch(t,{throttleEndTimeMillis:s,backoffCount:n}){await Ae(t.signal,s);try{const i=await this.client.fetch(t);return await this.storage.deleteThrottleMetadata(),i}catch(i){if(!ve(i))throw i;const a={throttleEndTimeMillis:Date.now()+vt(n),backoffCount:n+1};return await this.storage.setThrottleMetadata(a),this.attemptFetch(t,a)}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Re=60*1e3,Me=720*60*1e3;class Oe{get fetchTimeMillis(){return this._storageCache.getLastSuccessfulFetchTimestampMillis()||-1}get lastFetchStatus(){return this._storageCache.getLastFetchStatus()||"no-fetch-yet"}constructor(t,s,n,i,a){this.app=t,this._client=s,this._storageCache=n,this._storage=i,this._logger=a,this._isInitializationComplete=!1,this.settings={fetchTimeoutMillis:Re,minimumFetchIntervalMillis:Me},this.defaultConfig={}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function E(e,t){const s=e.target.error||void 0;return l.create(t,{originalErrorMessage:s&&s?.message})}const w="app_namespace_store",Pe="firebase_remote_config",Le=1;function ke(){return new Promise((e,t)=>{try{const s=indexedDB.open(Pe,Le);s.onerror=n=>{t(E(n,"storage-open"))},s.onsuccess=n=>{e(n.target.result)},s.onupgradeneeded=n=>{const i=n.target.result;switch(n.oldVersion){case 0:i.createObjectStore(w,{keyPath:"compositeKey"})}}}catch(s){t(l.create("storage-open",{originalErrorMessage:s?.message}))}})}class St{getLastFetchStatus(){return this.get("last_fetch_status")}setLastFetchStatus(t){return this.set("last_fetch_status",t)}getLastSuccessfulFetchTimestampMillis(){return this.get("last_successful_fetch_timestamp_millis")}setLastSuccessfulFetchTimestampMillis(t){return this.set("last_successful_fetch_timestamp_millis",t)}getLastSuccessfulFetchResponse(){return this.get("last_successful_fetch_response")}setLastSuccessfulFetchResponse(t){return this.set("last_successful_fetch_response",t)}getActiveConfig(){return this.get("active_config")}setActiveConfig(t){return this.set("active_config",t)}getActiveConfigEtag(){return this.get("active_config_etag")}setActiveConfigEtag(t){return this.set("active_config_etag",t)}getThrottleMetadata(){return this.get("throttle_metadata")}setThrottleMetadata(t){return this.set("throttle_metadata",t)}deleteThrottleMetadata(){return this.delete("throttle_metadata")}getCustomSignals(){return this.get("custom_signals")}}class Ne extends St{constructor(t,s,n,i=ke()){super(),this.appId=t,this.appName=s,this.namespace=n,this.openDbPromise=i}async setCustomSignals(t){const n=(await this.openDbPromise).transaction([w],"readwrite"),i=await this.getWithTransaction("custom_signals",n),a=Ct(t,i||{});return await this.setWithTransaction("custom_signals",a,n),a}async getWithTransaction(t,s){return new Promise((n,i)=>{const a=s.objectStore(w),c=this.createCompositeKey(t);try{const r=a.get(c);r.onerror=o=>{i(E(o,"storage-get"))},r.onsuccess=o=>{const u=o.target.result;n(u?u.value:void 0)}}catch(r){i(l.create("storage-get",{originalErrorMessage:r?.message}))}})}async setWithTransaction(t,s,n){return new Promise((i,a)=>{const c=n.objectStore(w),r=this.createCompositeKey(t);try{const o=c.put({compositeKey:r,value:s});o.onerror=u=>{a(E(u,"storage-set"))},o.onsuccess=()=>{i()}}catch(o){a(l.create("storage-set",{originalErrorMessage:o?.message}))}})}async get(t){const n=(await this.openDbPromise).transaction([w],"readonly");return this.getWithTransaction(t,n)}async set(t,s){const i=(await this.openDbPromise).transaction([w],"readwrite");return this.setWithTransaction(t,s,i)}async delete(t){const s=await this.openDbPromise;return new Promise((n,i)=>{const c=s.transaction([w],"readwrite").objectStore(w),r=this.createCompositeKey(t);try{const o=c.delete(r);o.onerror=u=>{i(E(u,"storage-delete"))},o.onsuccess=()=>{n()}}catch(o){i(l.create("storage-delete",{originalErrorMessage:o?.message}))}})}createCompositeKey(t){return[this.appId,this.appName,this.namespace,t].join()}}class De extends St{constructor(){super(...arguments),this.storage={}}async get(t){return Promise.resolve(this.storage[t])}async set(t,s){return this.storage[t]=s,Promise.resolve(void 0)}async delete(t){return this.storage[t]=void 0,Promise.resolve()}async setCustomSignals(t){const s=this.storage.custom_signals||{};return this.storage.custom_signals=Ct(t,s),Promise.resolve(this.storage.custom_signals)}}function Ct(e,t){const s=Object.assign(Object.assign({},t),e),n=Object.fromEntries(Object.entries(s).filter(([i,a])=>a!==null).map(([i,a])=>typeof a=="number"?[i,a.toString()]:[i,a]));if(Object.keys(n).length>W)throw l.create("custom-signal-max-allowed-signals",{maxSignals:W});return n}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class je{constructor(t){this.storage=t}getLastFetchStatus(){return this.lastFetchStatus}getLastSuccessfulFetchTimestampMillis(){return this.lastSuccessfulFetchTimestampMillis}getActiveConfig(){return this.activeConfig}getCustomSignals(){return this.customSignals}async loadFromStorage(){const t=this.storage.getLastFetchStatus(),s=this.storage.getLastSuccessfulFetchTimestampMillis(),n=this.storage.getActiveConfig(),i=this.storage.getCustomSignals(),a=await t;a&&(this.lastFetchStatus=a);const c=await s;c&&(this.lastSuccessfulFetchTimestampMillis=c);const r=await n;r&&(this.activeConfig=r);const o=await i;o&&(this.customSignals=o)}setLastFetchStatus(t){return this.lastFetchStatus=t,this.storage.setLastFetchStatus(t)}setLastSuccessfulFetchTimestampMillis(t){return this.lastSuccessfulFetchTimestampMillis=t,this.storage.setLastSuccessfulFetchTimestampMillis(t)}setActiveConfig(t){return this.activeConfig=t,this.storage.setActiveConfig(t)}async setCustomSignals(t){this.customSignals=await this.storage.setCustomSignals(t)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function $e(){N(new D(_t,e,"PUBLIC").setMultipleInstances(!0)),y(L,G),y(L,G,"esm2017");function e(t,{options:s}){const n=t.getProvider("app").getImmediate(),i=t.getProvider("installations-internal").getImmediate(),{projectId:a,apiKey:c,appId:r}=n.options;if(!a)throw l.create("registration-project-id");if(!c)throw l.create("registration-api-key");if(!r)throw l.create("registration-app-id");const o=s?.templateId||"firebase",u=Z()?new Ne(r,n.name,o):new De,T=new je(u),f=new yt(L);f.logLevel=I.ERROR;const d=new ye(i,At,o,a,c,r),M=new Fe(d,u),b=new Ie(M,u,T,f),m=new Oe(n,b,T,u,f);return Ce(m),m}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Ge(e){return e=g(e),await Te(e),Se(e)}async function We(){if(!Z())return!1;try{return await Et()}catch{return!1}}$e();export{Se as activate,Ce as ensureInitialized,Ge as fetchAndActivate,Te as fetchConfig,Ue as getAll,qe as getBoolean,Ve as getNumber,Be as getRemoteConfig,Ke as getString,R as getValue,We as isSupported,He as setCustomSignals,ze as setLogLevel};
