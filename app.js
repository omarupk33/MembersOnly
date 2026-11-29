require('dotenv').config();
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const passport = require('passport');
const initializePassport = require('./config/passport');
const db = require('./db/queries')
const loginRoute = require('./routes/loginRoute')
const registerRoute = require('./routes/registerRoute')
const postRoute = require('./routes/postRoute');
const { toString } = require('express-validator/lib/utils');

const app = express();
initializePassport(passport)

app.use(session({
    store: new pgSession({
        conString: process.env.DATABASEURL,
        createTableIfMissing: true
    }),

    secret:process.env.COOKIE_SECRET,
    resave:false,
    saveUninitialized: true,
    cookie: {maxAge: 30 * 24 * 60 * 60 * 1000},
}))


app.use(passport.initialize());
app.use(passport.session());



// View engine and middleware
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));

app.get('/', async(req, res, next)=>{
    const posts = await db.allPosts()
    console.log(posts)
      res.render('index', {posts: posts, user: req.user});
})

app.use('/login', loginRoute)
app.use('/register', registerRoute)
app.use('/post', postRoute)
app.get('/logout', (req, res, next)=>{
    req.logOut((err)=>{
        if(err){
            throw Error(`Logout Error: ${err}`)
        }
        res.redirect('/')
    })
})



app.get('/protected', async (req, res, next)=>{
    if(req.isAuthenticated && res.user){
    const haveMemberShip = await db.isSpecialMember(req.user.firstname)
    if(haveMemberShip){
        res.render('protected')
        return
    }
    }

    res.send('You don not have a membership')
})

// Add a secret route to make a member
app.get('/secretCode',(req, res, next)=>{
    res.render('secretCode')
})

app.post('/secretCode',async (req, res, next)=>{
    if(req.isAuthenticated){
    if(process.env.SECRET_CODE === String(req.body.code)){
    await db.makeMember(req.user.firstname)
}}
    res.redirect('/protected')
})

app.listen(process.env.PORT, (err)=>{
    if(err){
        throw Error(err)
    }
    console.log('Server running on Port: 3000')
})