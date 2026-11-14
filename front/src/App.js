/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useCallback } from "react";
import Routes from "./Routes";
import "./css/Commons.css";
import './App.css';

import { connect } from "react-redux";
import { actions as sessionActions, selectors as sessionSelectors } from "./reducers/session";

import { ConnectedRouter } from "connected-react-router";
import { history, persistor } from "./store";

import 'react-dates/initialize';
import 'react-dates/lib/css/_datepicker.css';

import useSessionTimeout from "./hooks/useSessionTimeout";



function App({ dispatch, isValidatingSession, isAuthenticated }) {

  useEffect(() => {
    function validateSession() {
      dispatch(sessionActions.getCurrentSession());
    }

    if (persistor.getState().bootstrapped) {
      validateSession();
      return;
    }

    const unsubscribe = persistor.subscribe(() => {
      if (persistor.getState().bootstrapped) {
        unsubscribe();
        validateSession();
      }
    });

    return () => unsubscribe();
  }, []);

  // Cierre de sesión por inactividad
  const handleInactivityTimeout = useCallback(() => {
    dispatch(sessionActions.logout());
    history.push('/login');
  }, [dispatch]);

  useSessionTimeout(isAuthenticated === true, handleInactivityTimeout);

  return (
    !isValidatingSession && (
      <div className="App">
        <ConnectedRouter history={history}>
          <Routes />
        </ConnectedRouter>
      </div>
    )
  );
}

const mapStateToProps = state => ({
  isValidatingSession: sessionSelectors.getIsValidatingSession(state),
  isAuthenticated: sessionSelectors.getIsAuthenticated(state),
});

export default connect(mapStateToProps)(App);

