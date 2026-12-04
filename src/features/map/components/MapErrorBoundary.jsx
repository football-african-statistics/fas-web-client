import { Component } from "react";
import PropTypes from "prop-types";

/**
 * Si el globo 3D lanza un error al dibujarse (p. ej. el navegador no puede crear el
 * contexto WebGL), muestra `fallback` en su lugar. Sin esta barrera, React
 * desmontaba toda la portada y la página quedaba en blanco.
 */
class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("3D map failed, showing the country list instead:", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

MapErrorBoundary.propTypes = {
  children: PropTypes.node,
  fallback: PropTypes.node.isRequired,
};

export default MapErrorBoundary;
