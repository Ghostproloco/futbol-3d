#!/usr/bin/env node
// Nombres de la versión de tienda (Google Play): para cada jugador real de js/real.js crea un nombre inventado que
// "recuerda" al real sin serlo. Regla (acordada con el dueño, dic. 2026):
//  · mismo país, posición, media, aspecto, dorsal y club (eso no se toca aquí);
//  · el nombre empieza por la misma letra y suena de su país, pero es otro nombre y otro apellido comunes;
//  · nunca cambiar una o dos letras (distancia mínima), ni apodos famosos, ni "Jr";
//  · nunca el apellido de otro jugador real del juego.
// Salida: js/store-names.js (solo nombres inventados, sin los reales). Uso: node tools/store-names.cjs [--muestra 0,1,2]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const REAL = eval('[' + read('js/real.js').match(/export const REAL = \[([\s\S]*?)\n\];/)[1] + ']');
const NATS = eval('[' + read('js/real-nat.js').match(/REAL_NAT = \[([\s\S]*?)\];/)[1] + ']');

// ---------- listas de nombres y apellidos comunes por zona ----------
const W = s => s.trim().split(/\s*,\s*/);
const P = {
  es_f: W(`Adrián, Aitor, Alberto, Alejandro, Álvaro, Andrés, Ángel, Antonio, Arnau, Bernat, Borja, Bruno, Carlos, César, Cristian, Daniel, David, Diego, Eduardo, Eloy, Enric, Ernesto, Esteban, Fabián, Felipe, Félix, Fernando, Francisco, Gerard, Gonzalo, Guillermo, Héctor, Hugo, Ignacio, Iker, Iván, Jaime, Javier, Jesús, Joaquín, Jordi, Jorge, José, Josep, Juan, Julio, Lander, Leandro, Lorenzo, Lucas, Luis, Manuel, Marc, Marcos, Mario, Martín, Mateo, Miguel, Nicolás, Óliver, Omar, Óscar, Pablo, Pau, Pedro, Quique, Rafael, Ramón, Raúl, Ricardo, Roberto, Rodrigo, Rubén, Salvador, Samuel, Santiago, Sergio, Teo, Tomás, Ulises, Unai, Urko, Valentín, Vicente, Víctor, Xavier, Yeray, Zacarías, Gorka, Oier, Asier, Ekain, Ibai, Kepa, Koldo, Yago, Nil, Pol, Biel, Quim, Erik, Edu, Gael, Leo, Izan`),
  es_l: W(`Acedo, Aguado, Alcaraz, Almagro, Andújar, Aranda, Arias, Arroyo, Ayala, Bermejo, Blanco, Bravo, Bustos, Cabrera, Calvo, Campos, Cano, Carmona, Castaño, Castro, Cebrián, Cortés, Crespo, Cuesta, Delgado, Domínguez, Duarte, Escudero, Espinosa, Esteve, Ferrer, Flores, Fuentes, Gallego, Garrido, Gil, Giménez, Guerrero, Guzmán, Herrera, Hidalgo, Huertas, Hurtado, Ibáñez, Iglesias, Jiménez, Jurado, Lara, León, Llamas, Lorente, Lozano, Luque, Macías, Manzano, Mármol, Medina, Mejía, Mena, Merino, Millán, Miranda, Molina, Montero, Mora, Moya, Navarro, Nieto, Núñez, Ochoa, Olivares, Ortega, Ortiz, Pacheco, Palacios, Pardo, Pascual, Peña, Prieto, Puig, Quesada, Quintana, Ramos, Reyes, Rincón, Robles, Rojas, Roldán, Rosales, Rubio, Salas, Salinas, Sanz, Serrano, Solís, Soria, Tapia, Toledo, Torres, Trujillo, Ugarte, Urrutia, Valero, Vallejo, Varela, Vega, Velasco, Vidal, Villar, Yáñez, Zamora, Zapata, Zubiri, Aizpurua, Echeverría, Goikoetxea, Iturbe, Larrea, Olabarria, Zabala, Etxebarria, Bonet, Coll, Fàbregas, Pujol, Roig, Soler, Vives, Llobet, Mas, Riera, Font, Bosch, Batlle, Casals, Dalmau, Grau, Oliva, Planas, Sala, Sitjà, Tort, Valls`),
  la_f: W(`Agustín, Alan, Alexis, Ángel, Brian, Bruno, Camilo, Carlos, Cristian, Damián, Diego, Edinson, Emiliano, Enzo, Exequiel, Ezequiel, Facundo, Federico, Fernando, Franco, Gastón, Germán, Gonzalo, Hernán, Ignacio, Iván, Jhon, Joaquín, Jonás, Juan, Julián, Kevin, Leandro, Lisandro, Lucas, Luciano, Marcelo, Martín, Mateo, Matías, Maximiliano, Milton, Nahuel, Nicolás, Óscar, Pablo, Ramiro, Rodrigo, Santiago, Sebastián, Thiago, Tomás, Ulises, Valentín, Walter, Wilmar, Yeferson, Yerson, Darwin, Brayan, Jefferson, Edwin, Freddy, Néstor, Héctor`),
  la_l: W(`Acosta, Aguirre, Alonso, Arévalo, Báez, Barrios, Benítez, Bustamante, Cabral, Cáceres, Cardozo, Castillo, Correa, Coronel, Duarte, Escobar, Espinoza, Ferreyra, Figueroa, Galeano, Gaitán, Godoy, Ibarra, Insaurralde, Jara, Ledesma, Lugo, Maidana, Medina, Mendoza, Molina, Montiel, Navarro, Núñez, Ojeda, Olmedo, Orellana, Ortiz, Paredes, Peralta, Quintero, Quiroga, Ríos, Rivas, Robles, Salazar, Sandoval, Sosa, Suárez, Toledo, Valdez, Vargas, Vera, Villalba, Zárate, Zapata, Aldana, Barrera, Cuello, Echeverri, Gamboa, Herrera, Leguizamón, Mosquera, Palacios, Rentería, Uribe, Valencia, Banega, Pereyra, Sanabria, Riveros`),
  br_f: W(`Adriano, Alisson, André, Anderson, Antônio, Arthur, Bernardo, Breno, Bruno, Caio, Carlos, Cauã, Cléber, Danilo, Davi, Diego, Douglas, Edson, Eduardo, Elias, Emerson, Everton, Fábio, Felipe, Fernando, Gabriel, Gilberto, Guilherme, Gustavo, Heitor, Hugo, Igor, Ítalo, Jardel, João, Jorge, José, Juliano, Kaio, Kauan, Leandro, Léo, Lucas, Luan, Luiz, Marcelo, Marcos, Mateus, Maurício, Murilo, Nathan, Nilton, Otávio, Paulo, Pedro, Rafael, Railson, Raul, Renan, Ricardo, Robson, Rogério, Ronei, Samuel, Sandro, Sávio, Thiago, Tiago, Ueslei, Valdir, Vitor, Wagner, Wallace, Wanderson, Wellington, Wesley, Willian, Yago, Yuri, Jailson, Edmar, Gerson, Lauro, Nelsinho, Ademir, Valdo, Vagner, Rivelino, Odair`),
  pt_l: W(`Almeida, Amaral, Andrade, Antunes, Araújo, Azevedo, Barbosa, Barros, Batista, Borges, Braga, Brito, Cabral, Caldeira, Campos, Cardoso, Carvalho, Castro, Coelho, Correia, Costa, Couto, Cunha, Dantas, Duarte, Esteves, Faria, Fernandes, Figueira, Fonseca, Freitas, Gaspar, Gomes, Guedes, Jardim, Leal, Leite, Lima, Lobo, Lopes, Macedo, Machado, Magalhães, Marques, Matos, Medeiros, Meireles, Mendes, Miranda, Monteiro, Moreira, Morais, Mota, Nascimento, Neves, Nogueira, Nunes, Pacheco, Paiva, Pereira, Pimenta, Pinheiro, Pinto, Queirós, Ramalho, Rebelo, Reis, Resende, Ribeiro, Rocha, Sampaio, Santana, Seabra, Serrano, Simões, Siqueira, Soares, Sousa, Tavares, Teixeira, Torres, Valente, Vasconcelos, Veloso, Viana, Vieira, Xavier, Zanetti`),
  pt_f: W(`Afonso, André, António, Bernardo, Bruno, Carlos, Cristiano, Daniel, David, Diogo, Duarte, Eduardo, Fábio, Filipe, Francisco, Gabriel, Gonçalo, Guilherme, Henrique, Hugo, Ivo, João, Jorge, José, Leonardo, Lourenço, Luís, Manuel, Marco, Martim, Mateus, Miguel, Nélson, Nuno, Paulo, Pedro, Rafael, Renato, Ricardo, Rodrigo, Rúben, Rui, Salvador, Samuel, Sérgio, Simão, Tiago, Tomás, Valter, Vasco, Vítor, Xavier`),
  fr_f: W(`Adrien, Alexandre, Antoine, Arthur, Aurélien, Bastien, Baptiste, Benoît, Benjamin, Bruno, Cédric, Clément, Corentin, Cyril, Damien, Denis, Dylan, Édouard, Élie, Émile, Enzo, Étienne, Évan, Fabien, Florian, Franck, Gaël, Gaëtan, Guillaume, Hugo, Jérémy, Jordan, Julien, Kévin, Killian, Kylian, Laurent, Léo, Loïc, Louis, Lucas, Malo, Marius, Mathis, Maxime, Mehdi, Nathan, Nicolas, Noé, Olivier, Pascal, Paul, Pierre, Quentin, Raphaël, Rémi, Romain, Rayan, Sacha, Samuel, Sébastien, Simon, Steve, Sylvain, Théo, Thibault, Thomas, Tristan, Valentin, Victor, Vincent, Wilfried, Warren, Xavier, Yann, Yoann, Yanis, Zinedine`),
  fr_l: W(`Arnaud, Aubert, Barbier, Baron, Benard, Bertin, Blanchard, Boucher, Bourgeois, Brun, Carré, Charpentier, Chevalier, Clément, Collin, Corbeel, Courtin, Dacosta, Delorme, Deschamps, Dubois, Dufour, Dumont, Durand, Duval, Fabre, Faure, Fleury, Fournier, Garnier, Gauthier, Gérard, Giraud, Guérin, Guillot, Hamon, Hébert, Henry, Hubert, Huet, Jacquet, Joly, Laforge, Lacroix, Lambert, Langlois, Laurent, Leblanc, Lebrun, Leclerc, Lefèvre, Legrand, Lemaire, Leroy, Lucas, Maillard, Marchand, Martel, Masson, Mercier, Meyer, Michaud, Morel, Moulin, Noël, Ollivier, Paris, Perrin, Picard, Poirier, Prévost, Renaud, Rey, Riviere, Roche, Rolland, Roussel, Roux, Royer, Sabatier, Simon, Tessier, Thibault, Urvoy, Uzan, Vasseur, Verdier, Vidal, Vincent, Weber, Hoarau, Payet, Grondin, Thomassin`),
  af_f: W(`Abdoulaye, Adama, Alassane, Aliou, Amadou, Aminata, Ansu, Babacar, Bakary, Boubacar, Cheikh, Djibril, Daouda, Fodé, Habib, Ibrahima, Idrissa, Ismaïla, Issa, Kalidou, Kader, Lamine, Lassana, Mamadou, Moussa, Modibo, Nampalys, Ousmane, Oumar, Pape, Salif, Samba, Seydou, Souleymane, Sékou, Tidiane, Youssouf, Yacouba, Zié, Wilfried, Serge, Jean-Philippe, Franck, Eric, Christian, Hervé, Arnaud, Junior, Stéphane, Gervais, Yves, Didier, Jérôme`),
  af_l: W(`Bamba, Bagayoko, Camara, Cissé, Cissokho, Coulibaly, Dembélé, Diaby, Diakité, Diallo, Diarra, Diatta, Diawara, Dieng, Diop, Diouf, Doucouré, Doumbia, Fall, Fofana, Gassama, Gueye, Kaboré, Kamara, Keïta, Kéita, Koné, Kouadio, Kouamé, Kouassi, Kourouma, Mbassi, Mbaye, Mbengue, Mendy, Ndao, Ndour, Niang, Ouattara, Ouédraogo, Sall, Samaké, Sanogo, Sarr, Seck, Sidibé, Sissoko, Sow, Sylla, Tall, Thiam, Touré, Traoré, Tchakounté, Tchato, Ngassa, Nkoulou, Mbia, Eboué, Zokora, Yao, Zadi, Gnahoré, Gbamin, Akpa, Yapi, Lobé, Bolasie, Kabasele, Lukaku, Mbemba, Mukiele, Mavuba, Kalulu, Nzonzi, Tshibola, Kakuta, Makengo, Mpasi, Ilunga, Kasongo, Tshimanga, Mbuyi`),
  afa_f: W(`Abdul, Ademola, Akwasi, Alex, Bright, Chidera, Chinedu, Daniel, Ebuka, Emeka, Emmanuel, Felix, Godfrey, Ibrahim, Isaac, Jonathan, Joseph, Kelechi, Kofi, Kwabena, Kwame, Kwasi, Moses, Nnamdi, Obinna, Olamide, Samuel, Semi, Taiwo, Tunde, Victor, Wilfred, Yaw, Yusuf, Zaidu, Kingsley, Godwin, Sunday, Peter, Rashid`),
  afa_l: W(`Abubakar, Adebayo, Adeleke, Adeyemi, Afriyie, Agyemang, Amoah, Ampadu, Asante, Awoniyi, Boateng, Bonsu, Danjuma, Eze, Fosu, Ibe, Iwobi, Kalu, Lawal, Mensah, Musa, Nwankwo, Nwosu, Obi, Odoi, Ogbonna, Okafor, Okeke, Okonkwo, Olawale, Onuoha, Opoku, Osei, Owusu, Quaye, Sarpong, Sackey, Salifu, Sowah, Tetteh, Uche, Yeboah, Agu, Bassey, Effiong, Etim, Ikpe, Nnaji, Onyeka, Oyelaran, Akinola`),
  en_f: W(`Aaron, Adam, Alex, Alfie, Andy, Archie, Ben, Billy, Bobby, Callum, Charlie, Chris, Connor, Dan, Danny, David, Declan, Dominic, Dylan, Eddie, Elliot, Ethan, Finley, Freddie, Gareth, George, Harrison, Harry, Harvey, Isaac, Jack, Jacob, Jake, James, Jamie, Jason, Jay, Joe, Jordan, Josh, Jude, Kai, Kieran, Kyle, Lewis, Liam, Louie, Luke, Marcus, Mason, Matt, Max, Nathan, Ned, Noah, Ollie, Owen, Patrick, Reece, Rhys, Ricky, Robbie, Ross, Ryan, Sam, Scott, Sean, Seth, Stuart, Taylor, Teddy, Theo, Toby, Tom, Tyler, Vince, Wes, Will, Zach, Aiden, Cole, Craig, Darren, Gavin, Grant, Ian, Neil, Rory, Shane, Wayne, Trent, Morgan, Brennan, Conor, Cian, Fionn, Tadhg, Ewan, Fraser, Hamish, Lachlan`),
  en_l: W(`Abbott, Ainsworth, Alden-Ashworth, Ashby, Ashworth, Atkins, Bailey, Barker, Barnes, Bennett, Blackwood, Bolton, Bradley, Brennan, Brooks, Burton, Carver, Chambers, Chandler, Clarke, Coleman, Cooper, Cotton, Crawford, Dawson, Dixon, Dobson, Draper, Edwards, Ellis, Ellison, Fairbairn, Farrell, Fisher, Fletcher, Foster, Fowler, Gibbs, Gibson, Goddard, Graham, Grant, Gray, Hale, Hall, Hamilton, Harding, Harper, Harrow, Hayes, Holloway, Holt, Hughes, Hunt, Jarvis, Jenkins, Jennings, Kemp, Kendrick, Kirby, Knight, Lambert, Langley, Lawson, Lowther, Marsh, Mason, Matthews, Mills, Moorcroft, Morley, Nash, Newton, Norris, Oakley, Osborne, Owens, Palmer, Parsons, Pearce, Pennington, Perry, Pickering, Porter, Quinn, Radford, Ramsey, Reid, Riley, Robson, Rowntree, Russell, Sawyer, Shaw, Simmons, Slater, Spencer, Stevens, Stone, Sutton, Taylor, Thornton, Tucker, Turner, Underwood, Vaughan, Wade, Walsh, Ward, Webb, Wells, Whitlock, Wilkins, Woods, Wright, Yardley, Young, Doyle, Byrne, Kavanagh, Gallagher, McAllister, McBride, McKenna, McLean, Murray, Fraser, Campbell, Douglas, Kerr, Mackay, Munro, Ross, Sinclair, Davies, Evans, Griffiths, Jones, Lloyd, Morgan, Powell, Price, Pritchard, Vaughan-Jones`),
  de_f: W(`Alexander, Andreas, Bastian, Ben, Benedikt, Christian, Christoph, Daniel, David, Dominik, Elias, Emil, Erik, Fabian, Felix, Finn, Florian, Frederik, Hannes, Jakob, Jan, Jannik, Jonas, Jonathan, Julian, Justus, Kai, Karl, Kevin, Konrad, Lars, Lennart, Leon, Linus, Luca, Lukas, Malte, Marco, Marius, Mats, Matthias, Max, Maximilian, Moritz, Niklas, Nico, Ole, Oliver, Pascal, Patrick, Paul, Philipp, Robin, Sebastian, Simon, Stefan, Sven, Thilo, Thomas, Tim, Timo, Tobias, Valentin, Vincent, Yannick, Xaver, Rafael, Granit, Silvan, Remo, Fabio, Ricardo`),
  de_l: W(`Adler, Albrecht, Arnold, Bauer, Baumann, Becker, Berger, Brandt, Braun, Busch, Dietrich, Ebert, Engel, Fischer, Franke, Friedrich, Fuchs, Graf, Gross, Günther, Haas, Hahn, Hartmann, Heinrich, Herrmann, Hoffmann, Horn, Huber, Jäger, Jung, Kaiser, Keller, Klein, Koch, Köhler, Kraft, Krämer, Kraus, Krüger, Kuhn, Lang, Lehmann, Lindner, Lorenz, Ludwig, Maier, Martens, Maurer, Meier, Möller, Nagel, Neumann, Nissen, Nölke, Otto, Peters, Pohl, Reuter, Richter, Ritter, Roth, Sauer, Schäfer, Scholz, Schreiber, Schröder, Schulze, Schuster, Seidel, Sommer, Stein, Steiner, Thiel, Ullrich, Vogel, Vogt, Wagner, Walter, Weber, Wendt, Werner, Winkler, Winter, Wolf, Zeller, Ziegler, Zimmermann, Gruber, Hofer, Moser, Pichler, Egger, Wallner, Brunner, Lechner, Aebischer, Frei, Gerber, Kälin, Meili, Zürcher`),
  it_f: W(`Alessandro, Alberto, Andrea, Antonio, Bruno, Carlo, Claudio, Cristian, Daniele, Dario, Davide, Domenico, Edoardo, Emanuele, Enrico, Fabio, Federico, Filippo, Francesco, Gabriele, Giacomo, Gianluca, Gianmarco, Giorgio, Giovanni, Giulio, Giuseppe, Ivan, Jacopo, Leonardo, Lorenzo, Luca, Manuel, Marco, Mario, Massimo, Matteo, Mattia, Michele, Nicola, Nicolò, Paolo, Pietro, Raffaele, Riccardo, Roberto, Salvatore, Samuele, Sandro, Simone, Stefano, Tommaso, Ugo, Valerio, Vincenzo, Walter, Yuri, Zeno`),
  it_l: W(`Amato, Barbieri, Bellucci, Benedetti, Bernardi, Bianchi, Bruno, Caputo, Caruso, Castelli, Colombo, Conte, Costa, D'Angelo, De Luca, De Santis, Esposito, Fabbri, Farina, Ferrara, Ferri, Fontana, Galli, Gallo, Gentile, Giordano, Grasso, Greco, Guerra, Leone, Lombardi, Longo, Mancini, Mancuso, Marchetti, Mariani, Martinelli, Mazza, Monti, Morelli, Moretti, Neri, Orlandi, Pagano, Palumbo, Parisi, Pellegrini, Piras, Rinaldi, Rizzo, Romano, Rossetti, Ruggiero, Russo, Sala, Santoro, Sartori, Serra, Silvestri, Testa, Valentini, Vitale, Zanetti, Zanella, Zucchi, Basile, Cattaneo, Donati, Fiore, Marino, Messina, Riva, Tedesco, Villa, Urbani`),
  nl_f: W(`Arjen, Bart, Bas, Bram, Casper, Daan, Dirk, Dries, Ferdi, Floris, Freek, Gijs, Hidde, Ilias, Jasper, Jelle, Jens, Jesse, Joep, Joost, Joris, Jurriën, Kees, Koen, Lars, Lieven, Luuk, Maarten, Mats, Milan, Niels, Noah, Olaf, Pieter, Quinten, Rick, Rob, Roel, Ruben, Sander, Sem, Siem, Stijn, Sven, Teun, Thijs, Thomas, Tim, Tom, Vincent, Wout, Xander, Yorick, Wouter, Jordy, Kenneth, Romeo, Dylan, Mitchel, Brandon, Glenn, Clarence, Edgar, Virgil, Lutsharel, Calvin, Jerdy, Quilindschy, Tijjani`),
  nl_l: W(`Aerts, Bakker, Beerens, Boer, Bosman, Brouwer, Claes, Coenen, de Boer, de Bruin, de Graaf, de Groot, de Haan, de Koning, de Ridder, de Vos, de Wit, Dekker, Dijkstra, Goossens, Haverkamp, Hendriks, Hermans, Hoekstra, Jacobs, Janssens, Kok, Kuipers, Maes, Meijer, Mertens, Mulder, Peeters, Peters, Pauwels, Postma, Prins, Smit, Smits, Timmermans, van Beek, van den Berg, van der Linden, van Dam, van Leeuwen, van Wijk, Verbeek, Verhoeven, Vermeulen, Visser, Vos, Wouters, Willems, Lemmens, Claessens, Brouns, Wijnaldum, Kluivert, Seedorf, Davids, Bogarde, Zeegelaar, Martha, Hooi, Lens, Ramselaar, Kongolo, Ritsma`),
  sc_f: W(`Anders, Andreas, Asger, Bjarke, Christian, Emil, Erik, Frederik, Gustav, Henrik, Jens, Jesper, Joakim, Johan, Jonas, Kasper, Lasse, Magnus, Mads, Martin, Mathias, Mikkel, Morten, Nils, Oskar, Ola, Rasmus, Simon, Sindre, Sondre, Sverre, Thomas, Tobias, Viktor, William, Hákon, Arnór, Gylfi, Albert, Isak, Lucas, Patrik, Daniel, Alexander, Teemu, Jukka`),
  sc_l: W(`Andersen, Bach, Berg, Bjørnstad, Dahl, Eriksen, Eklund, Fredriksen, Hansen, Haugen, Holm, Holst, Iversen, Jakobsen, Johansen, Karlsson, Kristensen, Larsen, Lindberg, Lund, Madsen, Mikkelsen, Nielsen, Nilsson, Nordin, Nyberg, Olsen, Paulsen, Pedersen, Rasmussen, Sandberg, Solberg, Strand, Svensson, Thomsen, Thorsen, Vik, Wikström, Ødegård, Østby, Gunnarsson, Halldórsson, Sigurðsson, Jónsson, Magnússon, Virtanen, Korhonen, Mäkinen`),
  sl_f: W(`Adam, Aleksandar, Andrej, Ante, Bartosz, Bojan, Branko, Dario, Darko, Dejan, Domagoj, Dominik, Dušan, Filip, Goran, Igor, Ivan, Ivo, Jakub, Jan, Josip, Kamil, Karol, Krzysztof, Lovro, Luka, Marko, Mateo, Mateusz, Mihailo, Milan, Miloš, Mirko, Nemanja, Nikola, Ondřej, Patrik, Pavel, Petar, Piotr, Radek, Sergej, Srđan, Stefan, Tomáš, Vladimir, Vojtěch, Zoran, Žan, Jure, Benjamin, Edin, Ermedin, Amar, Armin, Haris, Oleksandr, Mykola, Ruslan, Taras, Vitaliy, Artem, Andriy, Dmytro, Yaroslav, Nikita, Daler, Georgi, Kristian`),
  sl_l: W(`Babić, Bašić, Bogdan, Božić, Brkić, Čolak, Dąbrowski, Đokić, Dvořák, Gajić, Grabowski, Horvat, Hruby, Hrubý, Ilić, Jakubowski, Janković, Jovanović, Jurić, Kaczmarek, Kamiński, Klimek, Kos, Kovač, Kovačević, Kowalczyk, Kozak, Krajewski, Krejčí, Kučera, Lisowski, Lukić, Marković, Mazur, Milić, Mitrović, Nikolić, Novák, Novaković, Nowicki, Oražem, Pavlović, Perić, Petrović, Popović, Procházka, Radić, Ristić, Sobczak, Stojanović, Svoboda, Šimić, Tomić, Topić, Urban, Vasić, Vuković, Wiśniewski, Zając, Zelenko, Žagar, Begić, Hadžić, Mehić, Osmanović, Lysenko, Bondarenko, Hrytsenko, Kravchuk, Melnyk, Shevchuk, Tkachenko, Zinchenko, Vasiliev, Sokolov, Petrov, Dimitrov, Georgiev, Kolarov`),
  hu_f: W(`Ádám, Attila, Balázs, Bence, Dániel, Dávid, Dominik, Gábor, Gergő, Kristóf, László, Márton, Milos, Norbert, Péter, Roland, Tamás, Zsolt, Andrei, Alexandru, Bogdan, Cristian, Darius, Denis, Florin, Ianis, Ionuț, Mihai, Nicolae, Radu, Răzvan, Valentin, Vlad`),
  hu_l: W(`Balogh, Bognár, Farkas, Fodor, Horváth, Kiss, Kovács, Lakatos, Molnár, Nagy, Németh, Papp, Szabó, Szűcs, Tóth, Varga, Vincze, Albu, Barbu, Constantin, Dinu, Dumitru, Ene, Florea, Ionescu, Lazăr, Matei, Mocanu, Neagu, Oprea, Popa, Radu, Stan, Toma, Ursu`),
  al_f: W(`Agon, Albion, Amir, Arbër, Ardian, Armando, Arlind, Bekim, Besnik, Blerim, Dardan, Donat, Edon, Elseid, Endrit, Ermal, Fatos, Florent, Gentian, Granit, Ilir, Kastriot, Leart, Lirim, Marash, Milot, Nedim, Valon, Vedat, Xhemal, Yll, Zeki`),
  al_l: W(`Abazi, Ahmeti, Aliu, Avdiu, Bajrami, Berisha, Bytyqi, Dervishi, Elezi, Gashi, Hajdari, Hoxha, Hysa, Kastrati, Krasniqi, Kryeziu, Leka, Lila, Morina, Murati, Paqarada, Qerimi, Rama, Rexhepi, Selmani, Shala, Sylejmani, Thaçi, Veliu, Xhaka, Zeneli, Zekaj`),
  gr_f: W(`Anastasios, Andreas, Christos, Dimitrios, Georgios, Giannis, Ilias, Konstantinos, Kostas, Lazaros, Manolis, Nikos, Panagiotis, Pavlos, Sokratis, Stelios, Thanasis, Vangelis, Giorgi, Davit, Levan, Luka, Otar, Saba, Zurab, Guram, Khvicha, Gor, Henrikh, Tigran, Varazdat, Arda, Burak, Cengiz, Emre, Hakan, İsmail, Kaan, Kerem, Mert, Okay, Orkun, Ozan, Salih, Ferdi, Yunus, Zeki, Alper, Barış, Onur, Eran, Dor, Omri, Liel`),
  gr_l: W(`Alexiou, Antoniou, Christodoulou, Dimitriou, Georgiou, Ioannidis, Karagiannis, Konstantinou, Lamprou, Makris, Nikolaou, Oikonomou, Papadakis, Papadopoulos, Petridis, Siopis, Tsimikas, Vlachos, Zografos, Beridze, Chikhladze, Gelashvili, Japaridze, Kapanadze, Lobzhanidze, Mamardashvili, Tsiklauri, Abrahamyan, Grigoryan, Hovhannisyan, Aksoy, Akgün, Arslan, Aydın, Bozkurt, Çelik, Demir, Doğan, Erdem, Gürsoy, Kaya, Kılıç, Korkmaz, Öztürk, Şahin, Taşkın, Uysal, Yıldırım, Yılmaz, Yüksel, Cohen, Levi, Mizrahi, Peretz`),
  ar_f: W(`Abdallah, Achraf, Adel, Amine, Anass, Ayoub, Azzedine, Bilal, Brahim, Hakim, Hamza, Ilyas, Ismaël, Karim, Khalid, Mehdi, Mohamed, Mounir, Nabil, Nayef, Noussair, Oussama, Rachid, Riyad, Said, Sofiane, Soufiane, Walid, Yacine, Yassine, Youcef, Younes, Zakaria, Ziyad, Aïssa, Farid, Houssem, Ramy, Omar, Mahmoud, Haris, Amir`),
  ar_l: W(`Aït-Nouri, Amrabat, Aouar, Bennacer, Benrahma, Bensebaini, Belkacem, Boufal, Bouzid, Chaïbi, Chérif, Dahmani, Fadli, Feghouli, Ghezzal, Hadji, Haddad, Haouari, Idrissi, Kaddouri, Lamrani, Laïdouni, Mahrez, Mansouri, Mezouar, Naciri, Ouahbi, Rahmani, Saïdi, Slimani, Tahiri, Tazi, Yahyaoui, Zerrouki, Zeroual, Brahimi, Bouanani, Dari, Ezzalzouli, Hachimi, Hakimi, Benali, Boukhari`),
  jp_f: W(`Akira, Daichi, Daiki, Daizen, Haruto, Hidemasa, Hiroki, Hiroshi, Itsuki, Junya, Kaito, Kaoru, Keisuke, Ken, Kenta, Koki, Kota, Masaya, Ritsu, Ryo, Ryota, Sho, Shoya, Shuto, Sota, Takuma, Takumi, Tomoya, Wataru, Yu, Yuki, Yukinari, Yuto, Ayase, Takehiro, Kou`),
  jp_l: W(`Abe, Aoki, Endo, Fujita, Fukuda, Hara, Hayashi, Ikeda, Inoue, Ishikawa, Ito, Kato, Kimura, Kobayashi, Kondo, Kubota, Maeda, Matsumoto, Mori, Murakami, Nakamura, Nishimura, Ogawa, Okada, Ono, Saito, Sakai, Sasaki, Shimizu, Suzuki, Takahashi, Tanaka, Ueda, Watanabe, Yamada, Yamamoto, Yoshida`),
  kr_n: W(`Kim Do-hyun, Lee Ji-hoon, Lim Kyung-ho, Park Sung-min, Choi Jun-ho, Jung Woo-jin, Hwang Seung-ho, Oh Tae-yang, Yoon Ji-sung, Seol Min-jae, Cho Hyun-woo, Kang Dong-won, Bae Joon-seo, Han Jae-won, Nam Gi-hun, Son Ye-jun, Yang Hyun-soo`),
  as_n: W(`Arif Pratama, Bagus Santoso, Dimas Saputra, Eko Wijaya, Rizky Hidayat, Joel Navarro, Mark Reyes, Thanakorn Srisuk, Jaroslav Kim, Otabek Rakhimov, Eldor Nazarov, Noah Bennett, Henry Walsh, Tane Ngata`),
};
// famosos (de ahora o de antes): fuera de las listas para no dar el nombre de otro futbolista conocido
const FAMOSOS = new Set(W(`Achraf, Ampadu, Amrabat, Ansu, Aouar, Arda, Awoniyi, Ayase, Aït-Nouri, Bennacer, Benrahma, Bensebaini, Boateng, Bogarde, Bolasie, Bouanani, Boufal, Brahimi, Cengiz, Chaïbi, Daizen, Danjuma, Dari, Darwin, Davids, Drogba, Eboué, Edinson, Ezzalzouli, Feghouli, Ferdi, Fàbregas, Gbamin, Ghezzal, Granit, Gylfi, Hadji, Hakimi, Halldórsson, Henrikh, Hidemasa, Hoarau, Hooi, Hákon, Ismaïla, Iwobi, Jerdy, Jude, Jurriën, Kabasele, Kakuta, Kalidou, Kalulu, Kanté, Kaoru, Khvicha, Kluivert, Kolarov, Kongolo, Kylian, Laïdouni, Lens, Lisandro, Lobé, Lukaku, Lutsharel, Mahrez, Mamardashvili, Martha, Mavuba, Mbemba, Mbia, Mukiele, Nampalys, Nkoulou, Nzonzi, Ogbonna, Okafor, Okay, Orkun, Payet, Pujol, Quilindschy, Ramselaar, Ritsma, Ritsu, Rivelino, Riyad, Seedorf, Sigurðsson, Siopis, Slimani, Takehiro, Tijjani, Trent, Tsimikas, Virgil, Wanderson, Wataru, Wijnaldum, Xhaka, Yeboah, Yukinari, Zeegelaar, Zerrouki, Zidane, Zinchenko, Zinedine, Zokora, Ødegård`));
for (const k in P) P[k] = P[k].filter(x => !FAMOSOS.has(x));
// zona(s) por país: nombres de pila y apellidos (varias zonas = se mezclan, gana el que más recuerde al real)
const Z = {};
const set = (codes, f, l) => codes.split(' ').forEach(c => Z[c] = { f, l });
set('es', ['es_f'], ['es_l']);
set('ar uy py cl co mx ve ec do cr pe bo', ['la_f'], ['la_l', 'es_l']);
set('br', ['br_f'], ['pt_l']);
set('pt cv ao mz gw st', ['pt_f', 'br_f'], ['pt_l', 'af_l']);
set('fr', ['fr_f', 'af_f'], ['fr_l', 'af_l', 'ar_l']);
set('gp mq ht gf re', ['fr_f'], ['fr_l']);
set('be lu', ['fr_f', 'nl_f'], ['fr_l', 'nl_l', 'af_l']);
set('ch', ['de_f', 'fr_f'], ['de_l', 'fr_l', 'al_l']);
set('de at', ['de_f'], ['de_l', 'sl_l', 'afa_l']);
set('it sm', ['it_f'], ['it_l']);
set('nl sr cw', ['nl_f'], ['nl_l']);
set('gb-eng gb-sct gb-wls gb-nir ie us ca au nz jm tt', ['en_f'], ['en_l', 'afa_l']);
set('dk no se is fi ee fo', ['sc_f'], ['sc_l']);
set('pl cz sk hr rs si ba me mk ua ru bg by', ['sl_f'], ['sl_l']);
set('hu ro md', ['hu_f'], ['hu_l']);
set('al xk', ['al_f'], ['al_l']);
set('gr ge am tr il cy az', ['gr_f'], ['gr_l']);
set('ma dz tn eg jo ly sa qa iq', ['ar_f'], ['ar_l']);
set('sn ci ml gn cm cd cf tg ga bf bj mr km ne cg bi gq td rw', ['af_f'], ['af_l']);
set('gh ng gm zm tz sl lr ke ug zw za', ['afa_f'], ['afa_l']);
set('jp', ['jp_f'], ['jp_l']);
const FULL = { kr: 'kr_n', kp: 'kr_n' };
const KOREAN = /^(Kim|Lee|Park|Choi|Jung|Jeong|Hwang|Son|Oh|Seol|Cho|Kang|Bae|Han|Yang|Paik|Hong|Yoon|Lim|Seo|Ji)\s/;
set('id ph th uz cn', ['en_f'], ['en_l']);

// ---------- parecido ----------
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss').toLowerCase().replace(/[^a-z]/g, '');
function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
const syl = s => (s.match(/[aeiouy]+/g) || []).length;
// ¿demasiado parecido? (lo prohibido: el real con una o dos letras cambiadas, o contenido dentro)
function tooClose(real, cand) {
  const a = norm(real), b = norm(cand); if (!a || !b) return false;
  if (a === b) return true;
  if (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a))) return true;
  let pre = 0; while (pre < a.length && a[pre] === b[pre]) pre++;
  if (pre >= 3 && lev(a, b) < 4) return true;   // Vivian / Vives
  return lev(a, b) < Math.max(3, Math.ceil(0.45 * Math.max(a.length, b.length)));
}
// cuánto recuerda (más alto = mejor): misma inicial, mismo largo, mismo final, mismas sílabas
function evoke(real, cand) {
  const a = norm(real), b = norm(cand); let s = 0;
  if (a[0] === b[0]) s += 10; else return -99;
  if (a[1] === b[1]) s += 2;
  s -= Math.abs(a.length - b.length) * 0.7;
  if (a.slice(-1) === b.slice(-1)) s += 1.5;
  if (a.slice(-2) === b.slice(-2)) s += 1;
  if (syl(a) === syl(b)) s += 1;
  if (/-/.test(real) === /-/.test(cand)) s += 0.5;
  if (/\s/.test(cand) && !/\s/.test(real)) s -= 3;   // Doku → "de Vos": mejor un apellido simple
  return s;
}
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

// apellidos y nombres de todos los jugadores reales: nunca se usan (no dar el nombre de otro real)
const REALWORDS = new Set();
REAL.forEach(R => R[2].split(',').forEach(s => { const n = s.trim().replace(/\s+\d+$/, ''); n.split(/[\s-]+/).forEach(w => w.length > 2 && REALWORDS.add(norm(w))); }));
const used = new Map(), fulls = new Set();
const pool = keys => [...new Set(keys.flatMap(k => P[k]))];
const FIRSTS = Object.keys(P).filter(k => k.endsWith('_f')), LASTS = Object.keys(P).filter(k => k.endsWith('_l'));
let AVOID = new Set();
const FAM = [['es', 'la', 'pt', 'br', 'it'], ['fr', 'af', 'ar', 'nl'], ['en', 'afa', 'de', 'nl'], ['de', 'nl', 'sc', 'en'], ['sc', 'de', 'nl'], ['sl', 'hu', 'al', 'gr'], ['hu', 'sl'], ['al', 'sl', 'gr'], ['gr', 'al', 'sl'], ['ar', 'fr', 'af'], ['af', 'fr', 'afa'], ['afa', 'af', 'en'], ['jp'], ['it', 'es', 'pt']];
function pick(real, keys, salt, last = true) {
  const prim = new Set(P[keys[0]] || []);
  const best1 = ks => { const cands = pool(ks).filter(c => !AVOID.has(c) && !tooClose(real, c) && !(last && REALWORDS.has(norm(c))));
    let best = null, bs = -1e9, same = false;
    for (const c of cands) { const e = evoke(real, c); if (e > 0) same = true;
      const s = e + (prim.has(c) ? 1.5 : 0) - Math.min(used.get(c) || 0, 4) * 2.2 + hash(salt + c) * 0.9; if (s > bs) { bs = s; best = c; } }
    return [best, same]; };
  let [b, same] = best1(keys);
  if (!same) {   // misma inicial aunque sea de otra zona: primero las parecidas, luego cualquiera
    const suf = keys[0].endsWith('_f') ? '_f' : '_l', fam = FAM.find(f => f.some(z => keys[0].startsWith(z + '_'))) || [];
    for (const ks of [fam.map(z => z + suf).filter(k => P[k]), suf === '_f' ? FIRSTS : LASTS]) { const [b2, s2] = best1(ks); if (s2) { b = b2; break; } }
  }
  return b;
}
const PART = new Set(['de', 'da', 'do', 'dos', 'das', 'del', 'van', 'von', 'der', 'den', 'le', 'la', 'di', 'el', 'al', 'ben', 'mc', "o'"]);
const OVERRIDE = {   // los que el dueño vio y aprobó en la muestra (dic. 2026)
  'Courtois': 'Corbeel', 'Carreras': 'Castaño', 'Huijsen': 'Hurtado', 'Militão': 'Moreira', 'Alexander-Arnold': 'Alden-Ashworth', 'Rodrygo': 'Rogério',
  'Valverde': 'Varela', 'Bellingham': 'Blackwood', 'Bernardo Silva': 'Bruno Sousa', 'Mbappé': 'Mbassi', 'Vinícius Jr': 'Valdir Neves', 'Lunin': 'Lysenko',
  'Konaté': 'Kamara', 'Dumfries': 'Dekker', 'Tchouaméni': 'Tchakounté', 'Arda Güler': 'Alper Gürsoy', 'Endrick': 'Elias', 'Brahim Díaz': 'Bilal Domínguez',
  'Joan García': 'Jordi Gil', 'Balde': 'Bamba', 'Cubarsí': 'Cortés', 'Eric García': 'Enric Gómez', 'Koundé': 'Kouassi', 'Raphinha': 'Railson', 'Pedri': 'Paco',
  'Rodri': 'Rubén', 'Lamine Yamal': 'Lamar Yanes', 'Anthony Gordon': 'Aaron Grant', 'Gabriel Jesus': 'Gustavo Jardim', 'Szczęsny': 'Sobczak',
  'Christensen': 'Clausen', 'Cancelo': 'Correia', 'Frenkie de Jong': 'Freek de Groot', 'Fermín López': 'Félix Lozano', 'Dani Olmo': 'Diego Ortega',
  'Adeyemi': 'Aydin', 'Oblak': 'Oražem', 'Grimaldo': 'Guzmán', 'Cristian Romero': 'Carlos Robles', 'Le Normand': 'Le Gall', 'Llorente': 'Llamas',
  'Giuliano Simeone': 'Gianluca Sosa', 'Hjulmand': 'Holm', 'Barrios': 'Bustos', 'Álex Baena': 'Adrián Bravo', 'Julián Álvarez': 'Joaquín Acosta',
  'Lookman': 'Lawal', 'Musso': 'Medina', 'Hancko': 'Hrubý', 'Pubill': 'Puig', 'Koke': 'Koldo', 'Lee Kang-in': 'Lim Kyung-ho', 'Sørloth': 'Solberg',
  'Jonathan David': 'Jason Duval',
};
function invent(real, cc, salt) {
  if (OVERRIDE[real] && !AVOID.size) return OVERRIDE[real];
  const clean = real.replace(/\s+(Jr\.?|Júnior|Junior|Neto|Filho)$/i, '').trim();
  const z = Z[cc] || Z['gb-eng'];
  if (FULL[cc] && KOREAN.test(clean)) return pick(clean, [FULL[cc]], salt) || pick(clean.split(' ').pop(), ['en_l'], salt);
  let t = clean.split(/\s+/);
  if (t.length === 1) {   // un solo nombre: brasileños = nombre de pila; el resto = apellido
    const keys = cc === 'br' ? ['br_f'] : z.l, isF = cc === 'br';
    if (t[0].includes('-')) return t[0].split('-').map(w => pick(w, keys, salt + w)).join('-');
    return pick(t[0], keys, salt, !isF);
  }
  // nombre + apellido(s): partículas (de, van, Le…) se quedan; cada palabra se cambia
  const arab = (Z[cc] || {}).l?.includes('ar_l');
  if (!arab) t = t.filter((w, i) => !(i > 0 && /^el$/i.test(w)));   // "El" solo en nombres árabes
  if (PART.has(t[0].toLowerCase())) return [t[0], ...t.slice(1).map((w, i) => PART.has(w.toLowerCase()) ? w : pick(w, z.l, salt + i))].join(' ');   // Van Dijk
  const first = /^[A-Z]\.$/.test(t[0]) ? t[0] : pick(t[0], z.f, salt + 'f', false);
  const rest = t.slice(1).map((w, i) => PART.has(w.toLowerCase()) ? w :
    w.includes('-') ? w.split('-').map(x => pick(x, z.l, salt + x) || x).join('-') :
    pick(w, z.l, salt + i) || pick(w, ['es_l', 'en_l', 'fr_l', 'it_l', 'de_l'], salt + i));
  return [first, ...rest].join(' ');
}
const out = [], log = [];
REAL.forEach((R, ci) => {
  const nat = (NATS[ci] || '').split(',');
  const sq = R[2].split(',').map((s, i) => { const m = s.trim().match(/^(.*\S)\s+(\d+)$/); return { name: m[1], ovr: +m[2], cc: nat[i] || '' }; });
  const names = sq.map((p, i) => {
    AVOID = new Set(); let n = invent(p.name, p.cc, ci + ':' + i), k = 0;
    while ((fulls.has(n) || !n) && k < 12) { k++; const w = (n || '').split(/\s+/); AVOID.add(w[w.length - 1]); if (k > 4) w.forEach(x => AVOID.add(x)); n = invent(p.name, p.cc, ci + ':' + i + ':' + k); }   // sin nombres repetidos
    if (fulls.has(n)) throw new Error('repetido ' + n);
    fulls.add(n); n.split(/\s+/).forEach(w => used.set(w, (used.get(w) || 0) + 1));
    log.push([ci, R[0], p.name, n, p.cc]);
    // control: ninguna palabra del nombre puede ser casi igual a la palabra real correspondiente
    return `${n} ${p.ovr} ${p.cc}`;
  });
  out.push(names.join(', '));
});
// comprobaciones (sin partículas: "van den" igual en los dos no cuenta)
const strip = x => x.split(/\s+/).filter(w => !PART.has(w.toLowerCase())).join(' ');
const bad = log.filter(([, , r, n]) => !n || n.includes('undefined') || n.includes('null') || norm(r) === norm(n) || (OVERRIDE[r] == null && tooClose(strip(r), strip(n))));
if (bad.length) { console.error('Nombres no válidos:', bad.slice(0, 20)); process.exit(1); }
const arg = process.argv.indexOf('--muestra');
if (arg > 0) { const want = process.argv[arg + 1].split(',').map(Number); log.filter(l => want.includes(l[0])).forEach(l => console.log(`${l[1]}\t${l[2]} → ${l[3]}\t(${l[4]})`)); process.exit(0); }
if (process.argv.includes('--todo')) { log.forEach(l => console.log(`${l[1]}\t${l[2]} → ${l[3]}\t(${l[4]})`)); process.exit(0); }
const file = `// Versión de tienda (STORE): plantillas con nombres inventados que recuerdan a los reales (misma inicial y país,
// otro nombre). Generado por tools/store-names.cjs a partir de js/real.js: no editar a mano.
// Mismo orden de clubes y puestos que real.js. Cada jugador: "Nombre media país".
export const STORE_SQ = [
${out.map(s => '  ' + JSON.stringify(s)).join(',\n')},
];
`;
fs.writeFileSync(path.join(root, 'js/store-names.js'), file);
console.log(`js/store-names.js: ${log.length} jugadores, ${REAL.length} clubes, ${fulls.size} nombres distintos`);
