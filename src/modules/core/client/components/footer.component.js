import React from "react";
import { Container, Icon, List, Segment } from "semantic-ui-react";

const technologies = [
    { name: "Express", icon: "express", url: "https://expressjs.com" },
    { name: "Jest", icon: "jest", url: "https://jestjs.io" },
    { name: "MongoDB", icon: "mongodb", url: "https://www.mongodb.com" },
    { name: "Passport", icon: "passport", url: "https://www.passportjs.org" },
    { name: "React", icon: "react", url: "https://react.dev" },
    { name: "Redux", icon: "redux", url: "https://redux.js.org" },
    { name: "Webpack", icon: "webpack", url: "https://webpack.js.org" }
];

export default function Footer() {
    return (
        <Container>
            <Segment as="footer" className="site-footer">
                <div className="footer-content">
                    <div className="footer-identity">
                        <span className="footer-title">Gadget Catalog</span>
                        <span className="item-muted">
                            by <a href="https://shibbir.io">Shibbir Ahmed</a>
                        </span>
                    </div>
                    <List horizontal link inverted className="footer-links">
                        <List.Item as="a" href="https://github.com/shibbir/gadget-catalog">
                            <Icon name="github"/> GitHub
                        </List.Item>
                        <List.Item as="a" href="https://github.com/shibbir/gadget-catalog/issues">
                            <Icon name="bug"/> Report an issue
                        </List.Item>
                        <List.Item as="a" rel="license" href="https://github.com/shibbir/gadget-catalog/blob/master/LICENSE">
                            <Icon name="balance scale"/> MIT License
                        </List.Item>
                    </List>
                </div>
                <div className="footer-stack">
                    <span className="footer-stack-caption">Built with</span>
                    <ul className="footer-technologies" aria-label="Technologies used">
                        {technologies.map(technology => (
                            <li key={technology.icon}>
                                <a href={technology.url}>
                                    <img
                                        src={`/images/technology/${technology.icon}.svg`}
                                        className={`technology-${technology.icon}`}
                                        alt=""
                                        width="18"
                                        height="18"
                                    />
                                    <span>{technology.name}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </Segment>
        </Container>
    );
}
