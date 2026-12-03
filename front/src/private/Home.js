import React from "react";
import "../css/Commons.css";
import "./Nosotros.css";
import { connect } from "react-redux";

import 'react-multi-carousel/lib/styles.css';

import ContactPopup from "../components/contactPopup/ContactPopup";
import ConctactWidget from "../components/contactWidget/ConctactWidget";

function Nosotros({ dipatch }) {

  return (
    <div className="page-container" id="popup-root">
    <hr className="separator" />
    <div className="nosotros-form">

      <div>
          <p style={{ fontSize: "2.5rem", fontWeight: "bold", color: "#EB5E00" }}>¡Bienvenido!</p>
      </div>
      <ContactPopup>
      <ConctactWidget text="Contáctenos"/>
      </ContactPopup> 

      {/* <div className="intro-container">
        <p className="blue">
        Lorem ipsum is placeholder text commonly used in the graphic, print, 
        and publishing industries for previewing layouts and visual mockups.
        </p>
      </div> */}

      <div>
        <div >
            <p style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
              Contamos con Softwares de desarrollo nacional que pueden ser personalizados a cada empresa, tales como:
          </p>
        </div>
      </div> 
        <div style={{ "textAlign": "center" }}><a href="https://spitze-soft.dipromacom.net/productos" target="_blank" rel="noreferrer"><img style={{ "height": "90px" }} src={`/img/GoruEcosistema.png`} alt="GoruEcosistema" ></img></a></div>
        <hr></hr>
        <div className="home-tools">
          <img src={`/img/GoruEmpresarial.png`} alt="GoruEmpresarial" ></img>
          <img src={`/img/GoruRecursosHumanos.png`} alt="GoruRecursosHumanos" ></img>
          <img src={`/img/GoruGestion.png`} alt="GoruGestion" ></img>
          <img src={`/img/GoruPuntoVenta.png`} alt="GoruPuntoVenta" ></img>
          <img src={`/img/GoruControl.png`} alt="GoruControl" ></img>
          <img src={`/img/GoruBancos.png`} alt="goruBancos"></img>
          <img src={`/img/GoruFacturacion.png`} alt="GoruFacturacion" ></img>
          <img src={`/img/GoruCRM.png`} alt="GoruCRM" ></img>
          <img src={`/img/GoruPagoProveedores.png`} alt="GoruPagoProveedores" ></img>
          <img src={`/img/GoruProfesionales.png`} alt="GoruProfesionales" ></img>
          <img src={`/img/GoruTicket.png`} alt="GoruTicket" ></img>
          <img src={`/img/GoruContable.png`} alt="GoruContable" ></img>
          <img src={`/img/GoruCitas.png`} alt="GoruCitas" ></img>
      </div>  
    </div>
    </div>
  );
}
export default connect()(Nosotros);

