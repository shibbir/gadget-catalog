import React from "react";
import { Button, Icon, Divider } from "semantic-ui-react";

export default function IdentityProviders() {
    return (
        <>
            <Divider horizontal>or continue with</Divider>
            <div className="auth-providers">
                <Button as="a" basic href="/auth/google"><Icon name="google"/> Google</Button>
                <Button as="a" basic href="/auth/facebook"><Icon name="facebook"/> Facebook</Button>
            </div>
        </>
    );
}
