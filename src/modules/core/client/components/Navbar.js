import React from "react";
import { Link, NavLink } from "react-router";
import { Menu, Container, Icon, Image } from "semantic-ui-react";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
    return (
        <Container>
            <Menu borderless size="small" className="site-navbar">
                <Menu.Item as={Link} to="/" header>
                    <Image src="/images/logo.png" alt="Gadget Catalog" size="mini"/>
                </Menu.Item>
                <Menu.Item as={NavLink} to="/" end>Dashboard</Menu.Item>
                <Menu.Item as={NavLink} to="/items">Items</Menu.Item>
                <Menu.Menu position="right">
                    <Menu.Item className="theme-toggle-item"><ThemeToggle/></Menu.Item>
                    <Menu.Item as={NavLink} to="/profile">
                        <Icon name="user outline"/>
                        My profile
                    </Menu.Item>
                    <Menu.Item as="a" href="/api/logout">
                        <Icon name="sign out"/> Logout
                    </Menu.Item>
                </Menu.Menu>
            </Menu>
        </Container>
    );
}
