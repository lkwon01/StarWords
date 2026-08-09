import {
  UserManager,
  WebStorageStateStore
} from "https://cdn.jsdelivr.net/npm/oidc-client-ts@3.3.0/+esm";

const cognitoAuthConfig = {
  authority:
    "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_o1vVtmsNk",
  client_id: "2hu0i749jobhfo5om9bbs8o2e0",
  redirect_uri: `${window.location.origin}/auth/callback.html`,
  response_type: "code",
  scope: "openid email phone",

  stateStore: new WebStorageStateStore({
    store: window.localStorage
  }),

  userStore: new WebStorageStateStore({
    store: window.sessionStorage
  })
};

export const userManager = new UserManager(cognitoAuthConfig);

