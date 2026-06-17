import { Redirect, Route, Switch } from "react-router-dom";
import { Login } from "./Layout/Login";
import { ChatPage2 } from "./Layout/ChatPage2";

function App() {
  const isLoggedIn = !!localStorage.getItem("chat-username");

  return (
    <Switch>
      <Route exact path="/">
        {isLoggedIn ? <Redirect to="/chat" /> : <Redirect to="/login" />}
      </Route>

      <Route path="/login">
        {isLoggedIn ? <Redirect to="/chat" /> : <Login />}
      </Route>

      <Route path="/chat">
        {isLoggedIn ? <ChatPage2 /> : <Redirect to="/login" />}
      </Route>

      <Route path="*">
        <Redirect to="/" />
      </Route>
    </Switch>
  );
}

export default App;
