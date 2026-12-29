/* 現場管理ポータル：表示言語（日本語・スペイン語）。辞書と置き換えの仕組みは今の現場管理の写し。
   画面は日本語のまま作り、表示するときに置き換える。入力された文字は置き換えない */
    var LANG = (function() { try { return localStorage.getItem('portalLang') === 'es' ? 'es' : 'ja'; } catch (e) { return 'ja'; } })();
    var I18N_ES = {
      'ログアウト': 'Cerrar sesión', '現場選択': 'Obras', '現場選択へ': 'Obras', '戻る': 'Volver', '設定': 'Configuración',
      '現場管理システム': 'Gestión de obras',
      'ログイン / 新規登録': 'Iniciar sesión / Registrarse',
      'アカウントIDとパスワードを入力してください。': 'Ingrese su ID de cuenta y contraseña.',
      '未登録の場合はそのまま新規登録へ進みます。': 'Si no está registrado, pasará al registro.',
      '姓': 'Apellido', '名': 'Nombre', '姓名': 'Nombre completo', 'アカウントID': 'ID de cuenta', 'パスワード': 'Contraseña',
      'この端末でログインしたままにする': 'Mantener la sesión en este dispositivo',
      '新規登録・ログイン': 'Iniciar sesión / Registrarse', 'ログイン入力に戻る': 'Volver al inicio de sesión',
      '新規アカウント情報入力': 'Datos de la nueva cuenta', '新規登録を完了する': 'Completar registro',
      '未登録のアカウントです。お名前（姓・名）を入力してください。': 'Cuenta no registrada. Ingrese su apellido y nombre.',
      '姓と名を入力してください。直前のID・パスワードは引き継がれています。': 'Ingrese apellido y nombre. Se mantienen el ID y la contraseña ingresados.',
      'アカウントIDまたはメールアドレス': 'ID de cuenta o correo', '半角英数字記号（先頭0可）': 'Letras, números y símbolos',
      '照合・確認中...': 'Verificando...', '新規アカウント登録中...': 'Registrando cuenta...',
      'パスワードが正しくありません。': 'La contraseña no es correcta.',
      'アカウントIDを入力してください。': 'Ingrese su ID de cuenta.', 'パスワードを入力してください。': 'Ingrese su contraseña.',
      '姓を入力してください。': 'Ingrese su apellido.', '名を入力してください。': 'Ingrese su nombre.',
      'このアカウントIDは既に登録されています。ログインしてください。': 'Este ID de cuenta ya está registrado. Inicie sesión.',
      'ログインの有効期限が切れました。もう一度ログインしてください。': 'Su sesión expiró. Inicie sesión de nuevo.',
      '未登録のアカウントです。姓と名を入力して登録を完了してください。': 'Cuenta no registrada. Ingrese apellido y nombre para completar el registro.',
      '認証に失敗しました。': 'No se pudo verificar.', '登録に失敗しました。': 'No se pudo registrar.',
      'アカウントが存在しません。': 'La cuenta no existe.',
      // 現場一覧
      '現場新規追加': 'Agregar obra', '新規に現場を追加する場合は、EXD担当者に連絡': 'Para agregar una obra, contacte al encargado de EXD',
      '全て表示': 'Todos', '作業前': 'Antes de iniciar', '進行中': 'En curso', '完了調整中': 'Ajustes finales', '完了': 'Terminado', 'EXD管理': 'Gestión EXD',
      '着手': 'Inicio', '完成': 'Fin', '現場名で検索...': 'Buscar obra...', '再読み込み': 'Recargar',
      '現場情報を読み込んでいます...': 'Cargando obras...', '該当する現場がありません。': 'No hay obras.',
      // 新しい見た目 第3版（2026-12-25）
      '全部': 'Todos', '現場の情報': 'Datos', '写真を撮る': 'Tomar foto', '報告を書く': 'Escribir', '電話': 'Llamar', '電話する': 'Llamar', '地図': 'Mapa', 'まだありません': 'Todavía no hay', 'この現場を複製': 'Duplicar esta obra', '打合': 'Reunión', '品質安全': 'Calidad / seguridad', '下書き': 'Borrador', '送信する': 'Enviar', '写真や資料は、ここに落としても付けられます': 'También puede arrastrar y soltar aquí fotos y documentos', '付けた写真・資料は下書きに残りません。閉じますか？': 'Las fotos y documentos adjuntos no se guardan en el borrador. ¿Cerrar?', '全部読んだ': 'Marcar todo', '現場でしぼる': 'Por obra', 'フォルダの操作': 'Opciones de la carpeta', '画面を出すのにかかった時間：': 'Tiempo que tardó en mostrarse: ', '保存しました': 'Guardado',
      // 現場詳細
      '現場詳細': 'Detalle', '報告': 'Informes', '写真': 'Fotos', '資料': 'Documentos', '注文': 'Pedidos', '担当': 'Personal',
      '丸ダクト注文': 'Ducto redondo', '角ダクト注文': 'Ducto rectangular', '消耗品注文': 'Consumibles', '金物注文': 'Herrajes', '準備中': 'Próximamente', '製作伝票の入力': 'Hoja de fabricación', '日報': 'Diario',
      '現場情報編集': 'Editar obra', '編集する場合は現場管理者に連絡': 'Para editar, contacte al administrador de la obra',
      'Google Chat を開く': 'Abrir Google Chat', '現場住所 (押すとGoogle地図アプリが開きます)': 'Dirección (toque para abrir Google Maps)',
      'コンビニ': 'Tienda', '駐車場': 'Estacionamiento', 'ホームセンター': 'Ferretería',
      '工期 着手': 'Inicio de obra', '工期 完成': 'Fin de obra', '工事内容': 'Trabajo a realizar',
      'EXD案件担当者 / 連絡先': 'Encargado EXD / Contacto', '現場代理人 / 連絡先': 'Residente de obra / Contacto',
      '現場担当者1 / 連絡先': 'Encargado de obra 1 / Contacto', '現場担当者2 / 連絡先': 'Encargado de obra 2 / Contacto',
      '外観・ルート図1 なし': 'Sin fachada / ruta 1', '外観・ルート図2 なし': 'Sin fachada / ruta 2', '備考': 'Observaciones',
      '未設定': 'Sin datos', '特になし': 'Nada en particular', '現場情報を読み込み中...': 'Cargando datos de la obra...',
      'この現場の最新情報を再読み込み': 'Recargar datos de la obra', '最新データを取得しています...': 'Obteniendo datos...',
      '最新情報に更新しました。': 'Datos actualizados.', '更新しました。': 'Actualizado.',
      '施工に関する注意事項': 'Precauciones de la obra', '施工ルール・注意事項': 'Reglas y precauciones',
      '駐車スペース': 'Estacionamiento', '土日祝工事': 'Trabajo en fin de semana y feriados', '喫煙ルール': 'Reglas para fumar',
      'トイレ': 'Baño', '守衛手続': 'Trámite con vigilancia',
      '未確認': 'Sin confirmar', '現場内': 'En la obra', 'コインパーキング': 'Estacionamiento pagado',
      '土日共に可': 'Sábado y domingo', '土曜のみ可': 'Solo sábado', '日曜のみ可': 'Solo domingo', '不可': 'No permitido',
      'その他': 'Otro', '喫煙スペースのみ可': 'Solo en zona de fumadores', '敷地内or仮設': 'En el terreno o portátil',
      '無し': 'No hay', '有り': 'Sí hay',
      'その他ルール（全文自動展開）': 'Otras reglas', 'その他ルール（全権限で編集可能・全文自動展開）': 'Otras reglas (todos pueden editar)',
      '編集': 'Editar', '保存': 'Guardar', '取消': 'Cancelar', '保存中...': 'Guardando...',
      // 報告
      '報告を追加する': 'Agregar informe', '打合報告': 'Reunión', '通常報告': 'Informe normal', '追加報告': 'Informe adicional', '品質安全報告': 'Calidad y seguridad',
      '新規報告入力': 'Nuevo informe', '閉じる': 'Cerrar', '報告属性': 'Tipo de informe', '報告内容': 'Contenido',
      '画像添付（写真）': 'Adjuntar foto', '写真を撮影 / 選択': 'Tomar o elegir foto', '写真の保存先フォルダ': 'Carpeta para la foto',
      '資料データ添付（PDF等）': 'Adjuntar documento (PDF, etc.)', '資料ファイルを選択': 'Elegir documento', '資料の保存先フォルダ': 'Carpeta para el documento',
      '報告を送信する': 'Enviar informe', '送信中...': 'Enviando...', '報告を送信中...': 'Enviando informe...', 'キャンセル': 'Cancelar', 'キャンセルする': 'Cancelar', '搬入日が空です。このまま提出しますか？': 'La fecha de entrega está vacía. ¿Enviar así?', 'このまま提出': 'Enviar así', '搬入日を入れる': 'Poner la fecha',
      '文字のみ': 'Solo texto', '標準グリッド': 'Cuadrícula', '拡大表示': 'Vista grande',
      '報告を読み込んでいます...': 'Cargando informes...', '報告データを読み込んでいます...': 'Cargando informes...',
      '報告を再読み込み': 'Recargar informes', '該当する報告はありません。': 'No hay informes.',
      '本日の作業内容や報告事項を入力してください': 'Escriba el trabajo de hoy o lo que quiera informar',
      '添付写真': 'Foto adjunta', '添付写真を開く': 'Abrir foto adjunta', '添付資料': 'Documento adjunto', '添付ファイル': 'Archivo adjunto',
      '-- 保存先フォルダを選択 --': '-- Elija la carpeta --', 'フォルダを読み込み中...': 'Cargando carpetas...', '写真を圧縮しています...': 'Comprimiendo foto...',
      // 写真・資料
      '写真を追加': 'Agregar fotos', '資料を追加': 'Agregar documentos', 'フォルダを追加': 'Nueva carpeta', 'フォルダ追加': 'Nueva carpeta',
      'フォルダの移動': 'Mover carpeta', 'フォルダ移動': 'Mover carpeta', '選択中のフォルダの削除': 'Eliminar carpetas seleccionadas', '選択削除': 'Eliminar selección',
      '全選択': 'Seleccionar todo', '移動': 'Mover', '削除': 'Eliminar', '削除する': 'Eliminar', '削除中...': 'Eliminando...', '選択': 'Seleccionar', '選択解除': 'Quitar selección',
      '新しい順': 'Más recientes', '古い順': 'Más antiguos', '写真TOP': 'Fotos', '資料TOP': 'Documentos',
      'タップで元の写真を表示': 'Toque para ver la foto', 'タップで選択': 'Toque para seleccionar', 'タップで資料を開く': 'Toque para abrir el documento',
      'データ名・コメント編集': 'Editar nombre y comentario', '資料名編集': 'Editar nombre', '写真を再読み込み': 'Recargar fotos', '資料を再読み込み': 'Recargar documentos',
      // コメント
      'コメント': 'Comentarios', '送信': 'Enviar', 'コメントを入力': 'Comentario...', '相手を指定（メンション）': 'Mencionar a alguien',
      '写真へのコメント': 'Comentarios de la foto', '資料へのコメント': 'Comentarios del documento', '報告へのコメント': 'Comentarios del informe',
      'まだコメントはありません。': 'Aún no hay comentarios.', 'ここから未読': 'No leídos desde aquí','最初のコメントを送ってみましょう。': 'Envíe el primer comentario.',
      'このコメントを削除しますか？': '¿Eliminar este comentario?', 'コメントを削除しました。': 'Comentario eliminado.',
      // 担当
      '担当者一覧を読み込んでいます...': 'Cargando personal...', '担当者一覧を再読み込み': 'Recargar personal', '登録者が存在しません。': 'No hay personal registrado.',
      '編集を完了': 'Terminar edición',
      // お知らせ
      '不具合修正': 'Reportar fallo', '不具合修正の報告': 'Reportar un fallo', '閉じる': 'Cerrar', '写真を選ぶ': 'Elegir foto', 'どこが、どうおかしいか': 'Qué falla y dónde', '送る': 'Enviar', '送りました。ありがとうございます。': 'Enviado. Gracias.', '説明を書いてください。': 'Escriba una explicación.', '不具合を報告する': 'Reportar un fallo', '🛠 不具合の報告': '🛠 Reportar fallos', 'おかしな所を見つけたら、説明と画面の写真を送ってください。': 'Si ve algo raro, envíe una explicación y una foto de la pantalla.', 'スマホやパソコンで撮った画面の写真を選べます。': 'Puede elegir una foto de la pantalla tomada con el móvil o el ordenador.',
      'お知らせ通知': 'Avisos', 'すべて': 'Todos', '未読': 'No leídos', '既読済': 'Leídos', '並び順': 'Orden', '年月日順': 'Por fecha',
      '現場別': 'Por obra', '通知者': 'Autor', '全員': 'Todos', 'すべて既読にする': 'Marcar todo como leído',
      'お知らせを読み込んでいます...': 'Cargando avisos...', 'お知らせを更新しています...': 'Actualizando avisos...', 'お知らせを再読み込み': 'Recargar avisos',
      'お知らせはありません。': 'No hay avisos.', '未読のお知らせはありません。': 'No hay avisos sin leer.', '既読済のお知らせはありません。': 'No hay avisos leídos.',
      '@あなた': '@ti', '現場を開く': 'Abrir obra',
      'この端末は、まだ通知（音付き）を受け取る設定になっていません。': 'Este dispositivo aún no recibe notificaciones (con sonido).',
      'この端末で通知を受け取る': 'Recibir notificaciones en este dispositivo',
      'この開き方では端末への通知は使えません。ホーム画面のアイコン、またはPCアプリ「現場管理」から開いてください。': 'Al abrir así no funcionan las notificaciones. Ábrala desde el ícono de la pantalla de inicio o la app de PC.',
      // 設定
      'お知らせ通知設定': 'Configuración de avisos', 'この端末の通知の状態を確認しています...': 'Revisando las notificaciones de este dispositivo...',
      'この端末の通知を止める': 'Desactivar en este dispositivo', 'テスト通知を送る': 'Enviar notificación de prueba',
      '通知の音は、スマホ・PCの通知音が鳴ります（マナーモードや端末の通知設定に従います）。': 'Suena el tono de notificación del celular o PC (según el modo silencio y la configuración del dispositivo).',
      '通知する内容': 'Qué notificar', 'お知らせを通知する（全体）': 'Notificar avisos (todo)',
      '報告の追加・編集': 'Informes nuevos o editados', '写真の追加・編集': 'Fotos nuevas o editadas', '資料の追加・編集': 'Documentos nuevos o editados', '現場情報の追加・編集': 'Datos de obra nuevos o editados',
      '通知する現場': 'Obras a notificar', '読み込んでいます...': 'Cargando...',
      'オフにした内容・現場は端末に通知しません（お知らせ一覧には表示されます）。自分が行った操作は通知されません。': 'Lo desactivado no se notifica al dispositivo (sí aparece en la lista de avisos). Sus propias acciones no se notifican.',
      'お知らせ通知設定を保存': 'Guardar configuración de avisos', 'アカウント設定': 'Cuenta',
      'パスワード（変更するときだけ、新しいパスワードを入力）': 'Contraseña (solo si desea cambiarla)', 'googleアカウント': 'Cuenta de Google', '会社名': 'Empresa',
      '現在のパスワード（本人確認のため必須）': 'Contraseña actual (obligatoria)', 'ログインに使うのは「アカウントID」と「パスワード」だけです。': 'Para iniciar sesión solo se usan el ID de cuenta y la contraseña.',
      'アカウント設定を保存': 'Guardar cuenta', '変更しない場合は空欄のまま': 'Déjelo vacío si no lo cambia',
      '表示言語': 'Idioma', '担当している現場がありません。': 'No tiene obras asignadas.',
      '通知がブロックされています。端末（ブラウザ）の設定で、このアプリの通知を「許可」にしてください。': 'Las notificaciones están bloqueadas. Permítalas en la configuración del dispositivo (navegador).',
      // 現場の入力画面（主に管理者）
      '基本情報': 'Información básica', '現場を削除': 'Eliminar obra', '現場名': 'Nombre de la obra', '現場住所': 'Dirección de la obra', '案件フロー': 'Estado',
      '工期': 'Plazo de obra', '未定': 'Por definir', '担当者情報': 'Responsables', 'EXD案件担当者': 'Encargado EXD', '連絡先': 'Contacto',
      '現場代理人': 'Residente de obra', '現場担当者1': 'Encargado de obra 1', '現場担当者2': 'Encargado de obra 2',
      '外観・ルート図': 'Fachada y ruta', '外観・ルート図1': 'Fachada / ruta 1', '外観・ルート図2': 'Fachada / ruta 2', '写真を撮影 / 端末から選択': 'Tomar foto / Elegir del dispositivo',
      'この内容で現場を登録': 'Registrar obra', 'この内容で現場情報を編集する': 'Guardar cambios', 'この現場を複製する': 'Duplicar esta obra',
      'キャンセルして現場選択へ戻る': 'Cancelar y volver', '未定（タップして選択）': 'Por definir (toque para elegir)',
      '工事内容を記入': 'Escriba el trabajo', '現場独自ルール等を記入': 'Escriba las reglas propias de la obra', '補足事項等': 'Notas adicionales',
      '今日': 'Hoy', '前の月': 'Mes anterior', '次の月': 'Mes siguiente',
      '日': 'Do', '月': 'Lu', '火': 'Ma', '水': 'Mi', '木': 'Ju', '金': 'Vi', '土': 'Sá',
      '日報機能は準備中です。': 'El parte diario aún no está disponible.',
      // 日報
      '今月の集計': 'Resumen del mes', '日報入力': 'Registro del día', 'この月の日報': 'Registros del mes', '日付': 'Fecha', '区分': 'Tipo',
      '出勤': 'Trabajó', '欠勤': 'Falta', '有給': 'Vacaciones', '午前有給': 'Vacaciones (mañana)', '午後有給': 'Vacaciones (tarde)', '出勤時刻': 'Entrada', '退勤時刻': 'Salida', '夜勤（休憩なし）': 'Turno noche (sin descanso)',
      '現場': 'Obra', '現場名を入力して「追加」': 'Escriba la obra y toque Agregar', '追加': 'Agregar', '保存しました ✓': 'Guardado ✓', '日報': 'Registro diario', 'メモ': 'Nota', '作業内容など（任意）': 'Trabajo realizado, etc. (opcional)', 'この内容で保存': 'Guardar',
      '平日': 'Laborable', '所定休日': 'Sábado', '法定休日': 'Domingo/feriado', '実働': 'Trabajado', '時間外': 'Horas extra', '早退': 'Faltan',
      '夜勤': 'Turno noche', '出勤日数': 'Días trabajados', '所定休日出勤日数': 'Días en sábado', '所定休日時間外': 'Horas extra en sábado',
      '法定休日出勤日数': 'Días en domingo/feriado', '法定休日時間外': 'Horas extra en domingo/feriado', '早退時間': 'Horas faltantes',
      '欠勤日': 'Faltas', '有給日数': 'Vacaciones', '平日数': 'Días laborables', '未入力': 'Sin registro',
      '出勤日数から1日引かれます': 'Se descuenta 1 día de los días trabajados', '欠勤には数えません': 'No cuenta como falta',
      'この日の日報を削除しますか？': '¿Eliminar el registro de este día?', '日報を再読み込み': 'Recargar', '前回の現場': 'Obra anterior',
      '日報を読み込んでいます...': 'Cargando...', '※ 金額はこの画面には表示しません。': '* Los montos no se muestran en esta pantalla.',
      '日報を保存しました。': 'Registro guardado.', '日報を削除しました。': 'Registro eliminado.', '日報を使う権限がありません。': 'No tiene permiso para usar el registro diario.',
      // 体調チェック
      '体調チェックを始める前に': 'Antes de empezar el control de salud', '同意して始める': 'Aceptar y empezar',
      '記録した血圧・体調・症状は、現場での事故やけがを防ぐために使います。': 'La presión, el estado y los síntomas que registre se usan para prevenir accidentes en la obra.',
      '記録を見られるのは、あなたと、マスター、あなたの担当現場の現場管理者だけです。': 'Solo pueden verlos usted, el administrador general y el administrador de su obra.',
      '「要確認」「作業不可」になったときは、その人たちに通知が届きます。': 'Si sale "Revisar" o "No trabajar", se les avisa a ellos.',
      '新しいフォルダを作って追加': 'Crear carpeta nueva y agregar', 'ダウンロード': 'Descargar', 'ダウンロードフォルダに追加しました': 'Agregado a la carpeta de descargas', '保存の準備をしています...': 'Preparando...', '保存の準備ができました': 'Listo para guardar', '保存する': 'Guardar',
      '「保存する」を押すと共有メニューが開きます。': 'Al tocar "Guardar" se abre el menú Compartir.', '・写真アプリに入れる：「画像を保存」': '- Para Fotos: "Guardar imagen"',
      '・保存先を選ぶ：「“ファイル”に保存」': '- Para elegir carpeta: "Guardar en Archivos"', '共有メニューを開けませんでした。': 'No se pudo abrir el menú Compartir.',
      'ホーム画面のアイコンを作り直すと使えるようになる場合があります。': 'Puede funcionar si vuelve a crear el ícono de la pantalla de inicio.', 'DL': 'Bajar', 'ZIPにまとめています...': 'Creando ZIP...', 'ダウンロードの準備をしています...': 'Preparando la descarga...',
      'ZIPファイルの準備ができました': 'El archivo ZIP está listo', 'ダウンロードの準備ができました': 'La descarga está lista',
      '体調': 'Salud', '体調を開く': 'Abrir salud', '今日の体調チェックがまだです': 'Aún no registra su salud de hoy', '体調チェック': 'Control de salud',
      '自分の記録': 'Mis registros', 'みんなの体調': 'Salud del equipo', '今朝の体調チェック': 'Control de salud de esta mañana',
      '測り方': 'Cómo medir',
      '起きてから1時間以内（トイレの後、朝食と薬の前）': 'Dentro de 1 hora después de levantarse (después de ir al baño, antes del desayuno y de la medicina)',
      '座って1〜2分休んでから測る': 'Siéntese y descanse 1 o 2 minutos antes de medir', 'できれば2回測って、2回とも入力する': 'Si puede, mida 2 veces e ingrese ambas',
      '測定時刻': 'Hora de la medición', '時': 'Hora', '分': 'Minuto',
      '血圧・脈拍（1回目）': 'Presión y pulso (1.ª vez)', '血圧・脈拍（2回目）': 'Presión y pulso (2.ª vez)',
      '上（最高）': 'Alta', '下（最低）': 'Baja', '脈拍（任意）': 'Pulso (opcional)', '2回目も入力する': 'Ingresar 2.ª medición', 'やめる': 'Quitar',
      '睡眠': 'Sueño', '今日の体調': 'Cómo se siente hoy', '朝食': 'Desayuno', '前日の飲酒': 'Alcohol ayer', 'いつもの薬': 'Su medicina habitual',
      '前日の疲れ': 'Cansancio de ayer', '尿の色': 'Color de la orina', '夏の項目（熱中症対策）': 'Preguntas de verano (golpe de calor)',
      'よく眠れた': 'Dormí bien', '普通': 'Normal', '眠れていない': 'Dormí mal', '良い': 'Bien', '悪い': 'Mal', '食べた': 'Sí comí', '食べていない': 'No comí',
      'なし': 'Nada', '適量': 'Poco', '多め': 'Mucho', '飲んだ': 'La tomé', '飲み忘れ': 'Olvidé tomarla', '服薬なし': 'No tomo medicina',
      '残っていない': 'Nada cansado', '少し残っている': 'Algo cansado', 'かなり残っている': 'Muy cansado', '薄い': 'Clara', '濃い': 'Oscura',
      '気になる症状（あてはまるものを全部）': 'Síntomas (marque todos los que tenga)', '気になる症状': 'Síntomas',
      '頭痛': 'Dolor de cabeza', 'めまい': 'Mareo', '動悸': 'Palpitaciones', '胸の痛み': 'Dolor de pecho', '息苦しさ': 'Falta de aire', '発熱': 'Fiebre',
      'だるさ': 'Cansancio', '吐き気': 'Náuseas', '腰や関節の痛み': 'Dolor de espalda o articulaciones',
      '気になることがあれば（任意）': 'Si algo le preocupa (opcional)', '記録する': 'Registrar', 'この内容で書き直す': 'Guardar cambios',
      '最近の記録': 'Registros recientes', '体調記録を再読み込み': 'Recargar', 'みんなの体調を再読み込み': 'Recargar', '前の日': 'Día anterior', '次の日': 'Día siguiente',
      '通常': 'Normal', '要確認': 'Revisar', '作業不可': 'No trabajar',
      '問題ありません。今日も安全に作業しましょう。': 'Todo bien. Trabaje con seguridad hoy.',
      '職長（現場の責任者）に伝えてください。高所作業・重機の作業は見合わせてください。': 'Avise a su jefe de cuadrilla. No haga trabajos en altura ni con maquinaria pesada.',
      '今日は作業をしないでください。職長に連絡し、早めに医療機関を受診してください。': 'Hoy no trabaje. Avise a su jefe de cuadrilla y vaya al médico pronto.',
      '胸の痛み・息苦しさが強いときは、すぐに119番に電話してください。': 'Si el dolor de pecho o la falta de aire son fuertes, llame al 119 de inmediato.',
      '測定': 'medido', '血圧': 'Presión', '脈拍': 'Pulso', '確認済み': 'Revisado', '修正する': 'Corregir',
      'まだ記録はありません。': 'Aún no hay registros.', 'まだ入力していない項目があります：': 'Faltan datos: ', '血圧（上・下）': 'Presión (alta y baja)',
      '体調記録を読み込んでいます...': 'Cargando...', '体調記録を読み込めませんでした。': 'No se pudieron cargar los registros.',
      'みんなの体調を読み込んでいます...': 'Cargando...', '読み込めませんでした。': 'No se pudo cargar.', '保存できませんでした。': 'No se pudo guardar.',
      '対象の人がいません。': 'No hay personas.', '本人に確認した': 'Ya hablé con la persona', '最近の記録を見る': 'Ver registros recientes',
      '本人確認ができませんでした。もう一度ログインしてください。': 'No se pudo verificar su identidad. Inicie sesión de nuevo.',
      '体調が悪い': 'Se siente mal', '薬の飲み忘れ': 'Olvidó su medicina', '疲れが残っている': 'Sigue cansado', '尿の色が濃い': 'Orina oscura',
      '自動翻訳': 'Traducción automática', 'リンク:': 'Enlaces:', '原文': 'Ver original', '原文を隠す': 'Ocultar original', '翻訳を見る': 'Ver traducción', '翻訳を隠す': 'Ocultar traducción'
    };
    var I18N_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
    var I18N_ES_RE = [
      [/^(\d+)件$/, '$1'],
      [/^(\d+)件選択中$/, '$1 seleccionados'],
      [/^▼ 以前のお知らせを表示（残り(\d+)件）$/, '▼ Ver avisos anteriores ($1 más)'],
      [/^(\d{4})年(\d{1,2})月(\d{1,2})日$/, '$3/$2/$1'],
      [/^(\d{4})年(\d{1,2})月$/, '$2/$1'],
      [/^(\d{4})年$/, '$1'],
      [/^(\d{1,2})月$/, function(m, n) { return I18N_MONTHS[(+n - 1) % 12] || m; }],
      [/^(.+)　現場詳細$/, '$1 · Detalle'],
      [/^(.+)　情報編集$/, '$1 · Editar'],
      [/^💬 コメント(.*)$/, '💬 Comentarios$1'],
      [/^通信エラー: ([\s\S]*)$/, 'Error de conexión: $1'],
      [/^選択中: (.*)$/, 'Seleccionado: $1'],
      [/^元報告日: (.*)$/, 'Fecha original: $1'],
      [/^(.*)に削除しました$/, 'Eliminado: $1'],
      [/^例: (.*)$/, 'Ej.: $1'],
      [/^例 (\d+)$/, 'Ej. $1'],
      [/^血圧が高い（(.+)）$/, 'Presión alta ($1)'],
      [/^血圧が高め（(.+)）$/, 'Presión algo alta ($1)'],
      [/^血圧が低い（(.+)）$/, 'Presión baja ($1)'],
      [/^脈拍が少ない（(.+)）$/, 'Pulso bajo ($1)'],
      [/^脈拍が多い（(.+)）$/, 'Pulso alto ($1)'],
      [/^(現場代理人|現場担当者1|現場担当者2) (会社名|姓名|連絡先)$/, function(m, a, b) { return I18N_ES[a] + ': ' + I18N_ES[b].toLowerCase(); }],
      [/^連絡先 (\d+)$/, 'Contacto $1'],
      [/^このフォルダ直下には(写真|資料)がありません（サブフォルダを選択してください）。$/, function(m, k) { return 'No hay ' + (k === '写真' ? 'fotos' : 'documentos') + ' en esta carpeta (elija una subcarpeta).'; }],
      [/^(写真|資料)がありません。「(写真|資料)を追加」から保存してください。$/, function(m, k) { return k === '写真' ? 'No hay fotos. Use "Agregar fotos".' : 'No hay documentos. Use "Agregar documentos".'; }]
    ];
    // 先頭の記号（＋ ← ✕ 📌 など）は残して、その後ろの言葉を訳す
    var I18N_LEAD = /^([^0-9A-Za-z぀-ヿ㐀-鿿「（(]+)/;
    var I18N_JP = /[぀-ヿ㐀-鿿]/;
    var I18N_SKIP_SEL = '[data-i18n-skip], .cm-list, .rt-ed, script, style, textarea, #userEmail';
    var I18N_ATTR_SKIP_SEL = '[data-i18n-skip], .cm-list';   // 入力欄の中身は訳さないが、案内（placeholder）は訳す
    var i18nBusy = false, i18nHasEs = false;
    var i18nText = new WeakMap();   // 文字の元の日本語 { ja, out }
    var i18nAttr = new WeakMap();   // 属性の元の日本語 { placeholder: { ja, out }, ... }

    function i18nLookup(s) {
      if (Object.prototype.hasOwnProperty.call(I18N_ES, s)) return I18N_ES[s];
      for (var i = 0; i < I18N_ES_RE.length; i++) {
        var r = I18N_ES_RE[i];
        if (r[0].test(s)) { var o = s.replace(r[0], r[1]); if (o !== s) return o; }   // 変わらなかったら、ほかの決まりと先頭の記号（• など）を外した形も試す
      }
      // 新しい見た目（ui2）は見出しの先の絵文字を外してアイコンにする。「📱 アプリの版」の形でしか無い言葉も、絵文字なしで引けるようにする（2026-12-24）
      if (I18N_EMO.test(s)) return null;   // 記号の付いたままの文字には使わない（先の記号を外す形は i18nTranslate が別に試す）
      if (!i18nNoEmo) {
        i18nNoEmo = {};
        for (var k in I18N_ES) { if (I18N_EMO.test(k)) { var kk = k.replace(I18N_EMO, ''); if (!Object.prototype.hasOwnProperty.call(i18nNoEmo, kk)) i18nNoEmo[kk] = String(I18N_ES[k]).replace(I18N_EMO, ''); } }
      }
      if (Object.prototype.hasOwnProperty.call(i18nNoEmo, s)) return i18nNoEmo[s];
      // 決まり（I18N_ES_RE）も同じ：「📷 添付写真を開く（3枚）」の決まりで「添付写真を開く（3枚）」も引けるように、先の記号を外した決まりを作っておく（2026-12-25）
      if (!i18nNoEmoRe) {
        i18nNoEmoRe = [];
        I18N_ES_RE.forEach(function(r) {
          var src = r[0].source, m = src.match(I18N_EMO_SRC);
          if (!m) return;
          var rest = src.slice(m[0].length);
          if (/^\(\./.test(rest)) return;   // 「📄 (.+)を開く」のように外すと何にでも当たる決まりは作らない
          var re = new RegExp(m[1] + rest, r[0].flags);
          var to = typeof r[1] === 'function' ? (function(f) { return function() { return String(f.apply(null, arguments)).replace(I18N_EMO, ''); }; })(r[1]) : String(r[1]).replace(I18N_EMO, '');
          i18nNoEmoRe.push([re, to]);
        });
      }
      for (var j = 0; j < i18nNoEmoRe.length; j++) {
        var q = i18nNoEmoRe[j];
        if (q[0].test(s)) { var o2 = s.replace(q[0], q[1]); if (o2 !== s) return o2; }
      }
      return null;
    }
    // 外す記号：絵文字と、ボタンの先の ✓ ✕ ＋ ▼ ▲ ⬇（新しい見た目はこれも線のアイコンにする）
    var i18nNoEmo = null, i18nNoEmoRe = null, I18N_EMO = /^(?:\p{Extended_Pictographic}|[⚠☀✏✓✕＋▼▲⬇])\uFE0F?\s*/u;
    var I18N_EMO_SRC = /^(\^?)(?:\p{Extended_Pictographic}|[⚠☀✏✓✕＋▼▲⬇])(?:\uFE0F|\\uFE0F)?(?: |\\s\*|\\s\+|\\s\?|\\s)?/u;
    // 日本語 → 今の言語（見つからなければ null）
    function i18nTranslate(ja) {
      var s = String(ja);
      var core = s.trim();
      if (!core || !I18N_JP.test(core)) return null;
      var pre = s.slice(0, s.indexOf(core)), post = s.slice(s.indexOf(core) + core.length);
      var hit = i18nLookup(core);
      if (hit == null) {
        var lead = core.match(I18N_LEAD);
        if (lead) {
          var rest = core.slice(lead[1].length);
          var h2 = i18nLookup(rest);
          if (h2 != null) hit = lead[1] + h2;
        }
      }
      return hit == null ? null : pre + hit + post;
    }
    // プログラムの中で使う：T('保存') → 'Guardar'
    function T(ja) {
      if (LANG !== 'es') return ja;
      var t = i18nTranslate(ja);
      return t == null ? ja : t;
    }

    function i18nSkip(el) {
      return !el || (el.closest && el.closest(I18N_SKIP_SEL));
    }
    function i18nDoText(n) {
      var el = n.parentNode;
      if (!el || el.nodeType !== 1 || i18nSkip(el)) return;
      var cur = n.nodeValue, rec = i18nText.get(n);
      var ja = (rec && cur === rec.out) ? rec.ja : cur;
      var out = ja;
      if (LANG === 'es') {
        var t = i18nTranslate(ja);
        if (t != null) out = t;
      }
      if (out !== cur) n.nodeValue = out;
      if (out !== ja) i18nText.set(n, { ja: ja, out: out }); else i18nText.delete(n);
    }
    function i18nDoAttrs(el) {
      ['placeholder', 'title', 'aria-label'].forEach(function(a) {
        if (!el.hasAttribute(a)) return;
        var map = i18nAttr.get(el) || {};
        var cur = el.getAttribute(a), rec = map[a];
        var ja = (rec && cur === rec.out) ? rec.ja : cur;
        var out = ja;
        if (LANG === 'es') { var t = i18nTranslate(ja); if (t != null) out = t; }
        if (out !== cur) el.setAttribute(a, out);
        map[a] = { ja: ja, out: out };
        i18nAttr.set(el, map);
      });
    }
    function i18nApply(root) {
      if (!root) return;
      i18nBusy = true;
      try {
        if (root.nodeType === 3) { i18nDoText(root); return; }
        if (root.nodeType !== 1) return;
        if (!(root.closest && root.closest(I18N_ATTR_SKIP_SEL))) {
          i18nDoAttrs(root);
          root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(function(el) { if (!el.closest(I18N_ATTR_SKIP_SEL)) i18nDoAttrs(el); });
        }
        if (i18nSkip(root)) return;
        var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
        while ((n = w.nextNode())) list.push(n);
        list.forEach(i18nDoText);
      } finally {
        i18nBusy = false;
      }
    }

/* ---------- ここからポータルで増えた文 ---------- */
Object.assign(I18N_ES, {
  '現場管理ポータル': 'Portal de obras', '画面の明るさ': 'Brillo de la pantalla', 'トップの背景': 'Fondo de la lista de obras', '追加済み': 'Ya subidos', '追加済みから選ぶ': 'Elegir de los ya subidos', '報告を直す': 'Editar reporte', '保存する': 'Guardar', '直した内容は保存されていません。閉じますか？': 'Los cambios no se han guardado. ¿Cerrar?', '書いている途中の報告があります。先に送信するか、閉じてください。': 'Hay un reporte sin terminar. Envíelo o ciérrelo primero.', '中のフォルダを選んでください。': 'Elija una carpeta interior.', '写真がありません。': 'No hay fotos.', '資料がありません。': 'No hay archivos.', '新しく付けた写真・資料は下書きに残りません。': 'Las fotos y archivos nuevos no se guardan en el borrador.', '1つの報告に付けられるのは、写真20枚・資料10件までです。': 'Cada reporte admite hasta 20 fotos y 10 archivos.', '自動': 'Automático', '明るい': 'Claro', '暗い': 'Oscuro', '自動は、スマホ・パソコンの設定（夜は暗く など）に合わせて変わります。この端末だけの設定です。': 'En automático cambia según el ajuste del celular o PC (oscuro de noche, etc.). Solo se aplica a este dispositivo.', '現場の報告・写真・資料・注文をひとつに': 'Reportes, fotos, documentos y pedidos de la obra en un solo lugar', 'ログイン': 'Iniciar sesión', 'メールアドレス': 'Correo electrónico',
  'アカウントIDとパスワードを入力してください。': 'Ingrese su ID de cuenta y contraseña.', 'アカウントID': 'ID de cuenta',
  'メールアドレスとパスワードを入力してください。': 'Ingrese su correo y contraseña.',
  '初めての方・パスワードを忘れた方': 'Primera vez / Olvidé mi contraseña', '確認しています…': 'Verificando...',
  'ログインできませんでした。': 'No se pudo iniciar sesión.', '先にメールアドレスを入れてください。': 'Primero ingrese su correo.', '先にアカウントIDを入れてください。': 'Primero ingrese su ID de cuenta.',
  'メールを送れませんでした。': 'No se pudo enviar el correo.', 'メールアドレスかパスワードが違います。': 'El correo o la contraseña no son correctos.', 'アカウントIDかパスワードが違います。': 'La ID de cuenta o la contraseña no son correctas.',
  '回数が多すぎます。少し待ってからもう一度お試しください。': 'Demasiados intentos. Espere un poco e intente de nuevo.',
  'メールアドレスの形が正しくありません。': 'El formato del correo no es correcto.', 'アカウントIDの形が正しくありません。': 'El formato de la ID de cuenta no es correcto.', 'サーバーでエラーが発生しました。': 'Ocurrió un error en el servidor.',
  '権限がありません': 'Sin permiso', '権限がありません。': 'No tiene permiso.', '送れませんでした': 'No se pudo enviar', '電波なし': 'Sin señal', '未送信': 'No enviado',
  '送れなかったもの': 'No enviados', '（押すと詳しく）': '(toque para ver)', '電波がありません。': 'No hay señal.',
  '前に見た内容を表示しています。最新ではないことがあります。': 'Se muestra lo visto antes. Puede no estar actualizado.',
  '未送信（電波が戻ったら自動で送ります）：': 'No enviados (se enviarán al volver la señal):', '送れなかったもの：': 'No enviados:',
  '確認した': 'Entendido', '新しいVerがあります（押すと入れ替え）': 'Hay una nueva versión (toque para actualizar)', '入れ替えています…': 'Actualizando...',
  '一般作業員': 'Trabajador', '現場管理者': 'Encargado de obra', '担当なし': 'Sin asignar', '[変更中]': '[Cambiando]',
  'この現場は見られません。': 'No puede ver esta obra.', '公衆トイレ': 'Baño público', '注意事項': 'Precauciones', '施工に関する注意事項を更新': 'Precauciones de la obra actualizadas',
  'コメントの削除': 'Eliminar comentario', 'コメントは2000文字以内で入力してください。': 'El comentario debe tener hasta 2000 caracteres.', 'コメントは1000文字以内で入力してください。': 'El comentario debe tener hasta 1000 caracteres.',
  '読み込めませんでした（電波がないか、権限がありません）。': 'No se pudo cargar (sin señal o sin permiso).', '変更された権限はありません。': 'No hay cambios de permisos.', '担当の変更': 'Cambio de asignación',
  '保存先フォルダ': 'Carpeta de destino', '前へ': 'Anterior', '次へ': 'Siguiente', '縮小': 'Reducir', '拡大': 'Ampliar', 'ドライブで開く': 'Abrir en Drive',
  '電波がないため、この写真は表示できません。': 'Sin señal no se puede mostrar esta foto.', '電波のある所で一度開くと、次からは電波がなくても見られます。': 'Si la abre una vez con señal, luego podrá verla sin señal.',
  '写真を表示できませんでした。': 'No se pudo mostrar la foto.', 'まだ送信していません。送信が終わると開けます。': 'Aún no se ha enviado. Podrá abrirla al terminar el envío.',
  '電波がないため、この資料は開けません。': 'Sin señal no se puede abrir este documento.', 'この形式の資料は、画面の中では開けません。': 'Este formato no se puede abrir en pantalla.',
  '右上の「保存」から開いてください。': 'Ábralo con "Guardar" arriba a la derecha.', '資料を読み込んでいます…': 'Cargando documento...', '資料を開けませんでした。': 'No se pudo abrir el documento.',
  'PDFを表示する部品を読み込めませんでした。電波のある所で一度開いてください。': 'No se pudo cargar el visor de PDF. Ábralo una vez con señal.',
  'TOPには直接追加できません。保存先を選んでください': 'No se puede agregar directamente en TOP. Elija una carpeta', '移動先のフォルダを選んでください': 'Elija la carpeta de destino',
  '名前を入力してください:': 'Ingrese el nombre:', 'コメントを入力してください:': 'Ingrese el comentario:', '削除できるのは、マスター・現場管理者、または自分が追加したものだけです。': 'Solo puede eliminar el Maestro, el encargado o quien lo agregó.',
  'テスト現場を開いてください。': 'Abra una obra de prueba.', '登録済（送信待ち）': 'Registrado (esperando envío)', '画像を確認': 'Ver imagen', '伝票': 'Comprobante', '角ダクト': 'Ducto rectangular', '注文書': 'Pedido', '丸ダクト': 'Ducto redondo',
  '注文書の入力': 'Ingresar pedido', '注文ログ': 'Registro de pedidos', '作成': 'Crear', '題名を入れてください。': 'Ingrese un título.', 'ダクト仕様': 'Especificación de ducto', '保存先フォルダを選んでください。': 'Elija la carpeta de destino.',
  '工場へ提出は、電波のある所で行ってください。': 'Envíe a la fábrica en un lugar con señal.', '工場へ提出は、電波のある所で行ってください。入力した内容は保存されています。': 'Envíe a la fábrica en un lugar con señal. Lo ingresado está guardado.',
  '電波がないため開けません。電波のある所で一度開くと、次からは電波がなくても見られます。': 'Sin señal no se puede abrir. Si lo abre una vez con señal, luego podrá verlo sin señal.', '一覧から開き直してください。': 'Ábralo de nuevo desde la lista.',
  '提出': 'Enviar', '出勤日': 'Día laboral', '日報の削除': 'Eliminar parte diario', '時間': 'horas', '退勤が出勤より前になっています（夜勤のときは「夜勤」にチェックしてください）。': 'La salida es anterior a la entrada (si es turno de noche, marque "Turno de noche").',
  '体調記録の同意': 'Consentimiento de salud', '血圧（上）': 'Presión (alta)', '血圧（下）': 'Presión (baja)', '2回目の血圧（上）': '2.ª presión (alta)', '2回目の血圧（下）': '2.ª presión (baja)', '2回目の脈拍': '2.º pulso',
  '血圧の上と下が逆になっていないか確認してください。': 'Verifique que la presión alta y baja no estén invertidas.', '2回目の血圧は、上と下の両方を入力してください。': 'Ingrese ambas presiones de la 2.ª medición.',
  '2回目の血圧の上と下が逆になっていないか確認してください。': 'Verifique que la 2.ª presión alta y baja no estén invertidas.', '2回目の脈拍だけを入力することはできません。': 'No se puede ingresar solo el 2.º pulso.', '体調の確認': 'Revisión de salud', 'お知らせ': 'Aviso',
  'この端末（ブラウザ）は通知に対応していません。': 'Este dispositivo (navegador) no admite notificaciones.', 'iPhone・iPadは、ホーム画面に追加したアイコンから開くと通知を受け取れます。': 'En iPhone/iPad, abra desde el icono agregado a la pantalla de inicio para recibir notificaciones.',
  '✅ この端末で通知を受け取ります（アプリを閉じていても届きます）': '✅ Este dispositivo recibe notificaciones (aun con la app cerrada)', 'この端末は、まだ通知を受け取る設定になっていません。': 'Este dispositivo aún no está configurado para recibir notificaciones.',
  '設定しています…': 'Configurando...', '通知が許可されませんでした。': 'No se permitieron las notificaciones.', 'この端末で通知を受け取れるようになりました。': 'Este dispositivo ya puede recibir notificaciones.', 'この端末の通知を止めました。': 'Se detuvieron las notificaciones de este dispositivo.',
  'テスト通知を送っています…': 'Enviando notificación de prueba...', 'お返事がありません。少し待っても届かないときは、もう一度押してください。': 'Sin respuesta. Si no llega, toque de nuevo.', '送れませんでした。「この端末の通知を止める」を押してから、もう一度設定してください。': 'No se pudo enviar. Toque "Detener notificaciones" y configure de nuevo.',
  '読み込んでいます…': 'Cargando...', '📱 アプリの版': '📱 Versión de la app', '今の版：': 'Versión actual: ', '最新の版にする': 'Actualizar a la última versión', '新しい版が出ているときは、押すと入れ替わります。': 'Si hay una versión nueva, se actualizará al tocar.',
  '担当の現場はありません。': 'No tiene obras asignadas.', 'オフにした内容・現場は端末に通知しません（お知らせ一覧には表示されます）。自分が行った操作は通知されません。@で指定されたコメントと体調の知らせは、設定に関係なく届きます。': 'Lo desactivado no se notifica (sí aparece en Avisos). Sus propias acciones no se notifican. Los comentarios con @ y los avisos de salud siempre llegan.',
  'グラフ': 'Gráfica', '見る人': 'Persona', 'まだ記録がありません。': 'Aún no hay registros.', '脈拍': 'Pulso', 'ポータルで見られる日報は前月までです。': 'En el portal solo se ve hasta el mes anterior.',
  '半年より前は月ごとの平均を表示します。毎日の記録は、ドライブの体調管理のスプレッドシートにあります。': 'Lo anterior a seis meses se muestra como promedio mensual. Los registros diarios están en la hoja de cálculo de Drive.',
  '直近の記録': 'Registros recientes', '月ごとの平均（半年より前）': 'Promedio mensual (más de seis meses)',
  '名前': 'Nombre', 'グループ（マスターが決めます）': 'Grupo (lo define el Maestro)', '携帯番号（注文書の注文者の欄に出ます）': 'Celular (aparece en los pedidos)', 'パスワードを変える（メールでご案内します）': 'Cambiar contraseña (por correo)',
  '人の管理': 'Gestión de personas', '通知設定': 'Notificaciones', '保存しました。': 'Guardado.', '現場情報': 'Datos de la obra', '＋ 人を追加': '+ Agregar persona',
  'この端末で通知を受け取る': 'Recibir notificaciones aquí', 'この端末の通知を止める': 'Detener notificaciones', 'テスト通知を送る': 'Enviar notificación de prueba', '🌐 表示言語': '🌐 Idioma'
});
var I18N_DOW = { '日': 'dom', '月': 'lun', '火': 'mar', '水': 'mié', '木': 'jue', '金': 'vie', '土': 'sáb' };
Object.assign(I18N_ES, {
  '元日': 'Año Nuevo', '成人の日': 'Día de la Mayoría de Edad', '建国記念の日': 'Día de la Fundación', '天皇誕生日': 'Cumpleaños del Emperador', '春分の日': 'Equinoccio de primavera',
  '昭和の日': 'Día de Showa', '憲法記念日': 'Día de la Constitución', 'みどりの日': 'Día de la Naturaleza', 'こどもの日': 'Día de los Niños', '海の日': 'Día del Mar', '山の日': 'Día de la Montaña',
  '敬老の日': 'Día del Respeto a los Mayores', '秋分の日': 'Equinoccio de otoño', 'スポーツの日': 'Día del Deporte', '文化の日': 'Día de la Cultura', '勤労感謝の日': 'Día del Trabajo', '国民の休日': 'Feriado nacional', '振替休日': 'Feriado compensatorio'
});
// 日報の画面で訳が無かった言葉（2026-11-05 確認）と、有給の承認待ちの残り
Object.assign(I18N_ES, { '入力する人': 'Quién registra', '夜間作業': 'Trabajo nocturno', '残り 読み込み中…': 'Saldo: cargando...', '残り：読み込めませんでした': 'Saldo: no se pudo cargar', '残り：給与アプリに未登録': 'Saldo: no registrado en nómina' });
// 有給の承認待ちの見出しとボタン（2026-11-05）
Object.assign(I18N_ES, { '有給の承認待ち': 'Vacaciones por aprobar', '承認': 'Aprobar', '却下': 'Rechazar', 'はい': 'Sí', '有給の承認待ちはありません。': 'No hay vacaciones por aprobar.' });
I18N_ES_RE.unshift(
  [/^有給の承認待ち（(\d+)件）$/, 'Vacaciones por aprobar ($1)'],
  [/^「(承認|却下)」にしますか？$/, function(m, v) { return v === '承認' ? '¿Aprobar?' : '¿Rechazar?'; }],
  [/^記録 (\d+)日分　最新：(.*)$/, '$1 días registrados · Último: $2'],
  [/^(\d+)か月分$/, '$1 meses'],
  [/^\(([日月火水木金土])\)$/, function(m, d) { return '(' + I18N_DOW[d] + ')'; }],
  [/^(\d{1,2})月(\d{1,2})日\(([日月火水木金土])\)$/, function(m, a, b, d) { return b + '/' + a + ' (' + I18N_DOW[d] + ')'; }],
  [/^(\d+\/\d+) · 脈拍 (\d+)$/, '$1 · Pulso $2'],
  [/^(.+、.+)$/, function(m) { var P = m.split(/、(?!できない作業がある|医師の意見書が要る作業がある)/), hit = 0, r; if (P.length < 2) return m; r = P.map(function(p) { var h = i18nLookup(p); if (h != null) hit++; return h == null ? p : h; }).join(', '); return hit ? r : m; }],   // 1つも訳せないときは元のまま（文の「、」だけが「, 」に変わって混ざっていた。2026-12-14）
  [/^(?:(.+)　)?(最新を表示|端末の控えを表示|表示)：([\d.]+)秒(?:（開いてから ([\d.]+)秒）)?$/, function(m, a, b, c) { return (a ? a + ' · ' : '') + (b === '最新を表示' ? 'Actualizado' : b === '表示' ? 'Mostrado' : 'Copia local') + ': ' + c + ' s'; }],
  [/^(.+) あてに、パスワードを決めるメールを送りました。届かないときは迷惑メールも見てください。$/, 'Se envió un correo a $1 para definir la contraseña. Si no llega, revise el correo no deseado.'],
  [/^(.+) へ、パスワードを変えるメールを送りました。$/, 'Se envió a $1 un correo para cambiar la contraseña.'],
  [/^(\d+)台の端末にテスト通知を送りました。$/, 'Notificación de prueba enviada a $1 dispositivo(s).'],
  [/^読み込めませんでした：([\s\S]*)$/, 'No se pudo cargar: $1'],
  [/^保存できませんでした：([\s\S]*)$/, 'No se pudo guardar: $1'],
  [/^送れませんでした：([\s\S]*)$/, 'No se pudo enviar: $1'],
  [/^設定できませんでした：([\s\S]*)$/, 'No se pudo configurar: $1'],
  [/^(.+)を削除します。よろしいですか？$/, 'Se eliminará: $1. ¿Continuar?'],
  [/^新しいフォルダ名を入力してください（(.*)の中に作ります）:$/, 'Nombre de la carpeta nueva (dentro de $1):'],
  [/^(.+)へのコメント$/, 'Comentarios'],
  [/^📄 (.+)を開く$/, '📄 Abrir $1'],
  [/^(電波なし|未送信 \d+件|送れなかったもの \d+件)/, function(m, k, o, s) { return s.replace('電波なし', 'Sin señal').replace(/未送信 (\d+)件/, 'No enviados: $1').replace(/送れなかったもの (\d+)件/, 'Fallidos: $1').replace('（押すと詳しく）', ' (toque para ver)'); }],
  [/^(.+)の数字を確認してください（(.+)）$/, 'Revise el número de $1 ($2)']
);

/* ---------- 2026-12-06 注文資料タブ・各種資料作成・追加変更報告 ---------- */
Object.assign(I18N_ES, {
  '注文資料': 'Pedidos y documentos', '各種資料作成': 'Crear documentos', '🗂 各種資料作成': '🗂 Crear documentos', '追加変更報告など': 'Informe de adicionales, etc.',
  '← 注文資料へ戻る': '← Volver a pedidos y documentos', '各種書類': 'Documentos varios', '安全書類': 'Documentos de seguridad', '追加変更報告': 'Informe de adicionales y cambios', '写真台帳': 'Álbum de fotos de obra', '写真を並べてPDFに': 'Ordenar fotos en un PDF', '写真・PDF1枚＋コメント': '1 foto o PDF + comentario', '方眼紙・写真・PDFに書く': 'Escribir en cuadrícula, foto o PDF'
});
/* ---------- 2026-12-28 事業者パトロール（点検者・職長が見る所。元の表は日本語のまま） ---------- */
Object.assign(I18N_ES, {
  "事業者パトロール": "Inspección de seguridad", "点検・職長サイン": "Inspección y firma del capataz", "新しいパトロール": "Nueva inspección", "＋ 新しいパトロール": "＋ Nueva inspección", "パトロール": "Inspección",
  "あなたへのお願い": "Pendiente para usted", "パトロールの点検": "Hacer la inspección", "パトロールのサイン": "Firmar la inspección", "点検を入れる": "Llenar", "サインする": "Firmar",
  "点検者": "Inspector", "職長": "Capataz", "職長（サインする人）": "Capataz (quien firma)", "（自分）": " (yo)", "3次の会社（あれば）": "Empresa de 3.er nivel (si hay)", "点検を始める": "Empezar la inspección", "点検を頼む": "Pedir la inspección",
  "この現場に、点検者のほかに現場管理者・マスターがいません。「担当」で足してください。": "En esta obra no hay otro encargado ni administrador además del inspector. Agréguelo en «Encargados».",
  "サイン待ち": "Falta la firma", "点検中": "En inspección", "完了": "Terminado", "もう一度知らせる": "Avisar otra vez", "取り消す": "Cancelar inspección", "表を見る": "Ver la hoja", "表を全部見る": "Ver toda la hoja", "PDFを開く": "Abrir PDF", "直す": "Corregir",
  "パトロールはまだありません。": "Todavía no hay inspecciones.", "パトロールはまだありません。始めるのはマスターです。": "Todavía no hay inspecciones. Las empieza el administrador.",
  "当日の作業員数": "Número de trabajadores del día", "労務・安全衛生 書類の状況": "Documentos laborales y de seguridad", "書類はそろっている": "Los documentos están completos", "状況": "Situación", "本日の作業": "Trabajo de hoy",
  "点検項目（職長に聞く）": "Puntos a revisar (preguntar al capataz)", "全部 ○": "Todo ○", "内容": "Detalle", "＋ 内容を書く": "＋ Escribir detalle", "内容を書く": "Escribir detalle", "指導・教育・是正の内容": "Indicaciones, instrucción o corrección", "是正にも入れる": "Agregar también a Correcciones",
  "朝礼時の作業内容とあってますか？": "¿El trabajo coincide con lo dicho en la reunión de la mañana?", "作業足場は打合せ通りですか？": "¿El andamio está como se acordó?", "ひとりKYの項目は適切ですか？": "¿Es adecuado el análisis individual de peligros (KY)?", "危険作業は何ですか？": "¿Qué trabajos peligrosos hay?", "予定外作業は報告しましたか？": "¿Se informaron los trabajos no previstos?", "社会保険加入状況は適切ですか？": "¿Está en regla el seguro social?",
  "指導事項、その他": "Indicaciones y otros", "直近の安全衛生協議会資料よりの現場作業員への指導事項、その他": "Indicaciones a los trabajadores según el último consejo de seguridad, y otros",
  "職長にサインを頼む": "Pedir la firma al capataz", "サインを頼む": "Pedir la firma", "パトロール表": "Hoja de inspección", "作っています…": "Creando…", "× の項目はありません。": "No hay puntos con ×.", "（サインのあと、是正に入ります）": "(después de firmar pasa a Correcciones)",
  "職長サイン": "Firma del capataz", "サインを書く": "Escribir la firma", "書き直す": "Escribir de nuevo", "サインして送る": "Firmar y enviar", "サイン（氏名）を書いてください": "Escriba su firma (nombre)", "サインしました": "Ya firmé", "記入例（この大きさで横1行に）": "Ejemplo (de este tamaño, en una línea)",
  "PDFを作っています…": "Creando el PDF…", "PDFを保存しています…": "Guardando el PDF…", "是正に入れています…": "Agregando a Correcciones…",
  "当日の作業員数を入れてください。": "Escriba el número de trabajadores del día.", "「労務・安全衛生 書類の状況」の ○× を押してください。": "Marque ○ o × en «Documentos laborales y de seguridad».", "「労務・安全衛生 書類の状況」が × です。状況を書いてください。": "Marcó × en «Documentos laborales y de seguridad». Escriba la situación.", "本日の作業を入れてください。": "Escriba el trabajo de hoy.", "日付を入れてください。": "Ponga la fecha.",
  "電波のある所で行ってください。入れた内容は、この端末に残っています。": "Hágalo donde haya señal. Lo que escribió sigue guardado en este dispositivo.", "このパトロールは、もう済んでいるか、取り消されています。": "Esta inspección ya terminó o fue cancelada.", "職長のサインを待っています。": "Se espera la firma del capataz.", "点検者が入れているところです。": "El inspector la está llenando.",
  "点検に戻して直します。職長には、もう一度サインを頼んでください。": "Vuelve a la inspección para corregirla. Pida otra vez la firma al capataz.", "このパトロールを取り消します。入れた内容も消えます。よろしいですか？": "Se cancelará esta inspección y se borrará lo escrito. ¿Continuar?", "練習用現場では、事業者パトロールは使えません。": "En la obra de práctica no se puede usar la inspección de seguridad.",
  "事業者パトロールの点検をお願いします。": "Por favor haga la inspección de seguridad."
});
{
  const Q = ['朝礼時の作業内容とあってますか？', '作業足場は打合せ通りですか？', 'ひとりKYの項目は適切ですか？', '危険作業は何ですか？', '予定外作業は報告しましたか？', '社会保険加入状況は適切ですか？'];
  Q.forEach(q => { I18N_ES['「' + q + '」の ○× を押してください。'] = 'Marque ○ o × en «' + I18N_ES[q] + '».'; I18N_ES['「' + q + '」が × です。内容を書いてください。'] = 'Marcó × en «' + I18N_ES[q] + '». Escriba el detalle.'; });
}
I18N_ES_RE.unshift(
  [/^(.+) さんに頼みました。$/, 'Se pidió la inspección a $1.'],
  [/^(.+) さんに、サインを頼みます。$/, 'Se pedirá la firma a $1.'],
  [/^(.+) さんに、サインを頼みました。$/, 'Se pidió la firma a $1.'],
  [/^(.+) さんに知らせました。$/, 'Se avisó a $1.'],
  [/^× (\d+)件$/, '× $1'],
  [/^事業者パトロールのサインをお願いします。（点検者 (.+)）$/, 'Por favor firme la inspección de seguridad. (Inspector: $1)'],
  [/^事業者パトロールの職長サインが済みました。「(.+)」$/, 'El capataz ya firmó la inspección de seguridad. «$1»'],
  [/^サインを送りました。\n「(.+)」を、資料の「安全書類／事業者パトロール」に保存しました。$/, 'Firma enviada.\n«$1» se guardó en Documentos («安全書類／事業者パトロール»).'],
  [/^サインを送りました。\n「(.+)」を、資料の「安全書類／事業者パトロール」に保存しました。\n是正に (\d+)件入れました。$/, 'Firma enviada.\n«$1» se guardó en Documentos («安全書類／事業者パトロール»).\nSe agregaron $2 a Correcciones.']
);
/* ---------- 2026-12-27 進捗状況（進捗・是正）。担当者（現場管理者ではない人）が見る所 ---------- */
Object.assign(I18N_ES, {
  "工務": "Gestión",
  "進捗・是正": "Avance y correcciones",
  "進捗": "Avance",
  "是正": "Correcciones",
  "＋ 図面を登録": "＋ Registrar plano",
  "図面を登録": "Registrar plano",
  "図面がまだありません。図面は現場管理者が登録します。": "Todavía no hay planos. Los registra el encargado de la obra.",
  "まだなぞっていません": "Todavía sin marcar",
  "残り": "Pendientes",
  "未": "Pendiente",
  "直した": "Corregido",
  "全部の業者": "Todas las empresas",
  "業者別の一覧をPDFにする": "Lista por empresa en PDF",
  "この条件の是正はありません。": "No hay correcciones con este filtro.",
  "是正はまだありません。": "Todavía no hay correcciones.",
  "期限": "Plazo",
  "過ぎています": "(vencido)",
  "色": "Colores",
  "灰色の面積に対する割合": "Porcentaje del área gris",
  "まだ": "Falta",
  "写真の番号": "Números de foto",
  "件": "",
  "1つ戻す": "Deshacer",
  "全体": "Todo",
  "業者": "Empresa",
  "担当の人": "Responsable",
  "直してほしい内容": "Qué hay que corregir",
  "直す前の写真": "Fotos antes",
  "直した後の写真": "Fotos después",
  "写真を入れる": "Agregar fotos",
  "📷 写真を入れる": "📷 Agregar fotos",
  "写真タブから": "Desde Fotos",
  "写真はありません": "No hay fotos",
  "「直した」にする": "Marcar como corregido",
  "写真を足す": "Agregar foto",
  "書いた人": "Escrito por",
  "直した人": "Corregido por",
  "確認した人": "Verificado por",
  "直した後の写真を入れてください。": "Agregue la foto después de corregir.",
  "図面を読み込んでいます…": "Cargando el plano…",
  "まだ読み込めません": "Aún no se puede cargar",
  "▼ 小さくする": "▼ Reducir",
  "小さくする": "Reducir",
  "▲ 開く": "▲ Abrir",
  "まだ保存していません。閉じますか？": "No se ha guardado. ¿Cerrar?",
  "保存しないで閉じる": "Cerrar sin guardar",
  "指1本（マウスは押したまま）で図面を動かし、指2本（マウスの輪）で大きくできます。": "Mueva el plano con un dedo y amplíe con dos dedos.",
  "図面の絵を読み込めませんでした。電波のある所で開き直してください。": "No se pudo cargar el plano. Ábralo de nuevo con señal."
});
/* ---------- 2026-12-07 安全書類の届3つ（届の中身は日本語のまま。届の様式が日本語のため） ---------- */
Object.assign(I18N_ES, {
  '持込機械等使用届': 'Aviso de uso de maquinaria traída', '機械と点検表': 'Máquinas e inspección', '有機溶剤・特定化学物質持込使用届': 'Aviso de uso de disolventes y químicos', '薬品・SDS付き': 'Productos químicos con SDS', '脚立使用許可願い': 'Solicitud de uso de escalera', '2m未満の脚立': 'Escalera de menos de 2 m',
  '🔒 安全書類の届のPDF': '🔒 PDF de avisos de seguridad', '書き換え禁止のパスワード': 'Contraseña contra edición', 'パスワードを保存': 'Guardar contraseña'
});

/* ---------- 2026-11-14 日本語のまま残っていた所（現場カードの未読・注文メニュー・日報・体調） ---------- */
Object.assign(I18N_ES, {
  '金物注文（添付）': 'Herrajes (adjunto)', '添付して工場へ提出': 'Adjuntar y enviar a fábrica', '下書き保存': 'Guardar borrador', '下書きを消す': 'Borrar borrador', '保存しました ✓': 'Guardado ✓', '写真・資料は下書きに残りません。': 'Las fotos y documentos no se guardan en el borrador.', '下書きにする文がありません。': 'No hay texto para guardar como borrador.', 'この端末に保存できませんでした。': 'No se pudo guardar en este dispositivo.', '下書きを消しますか？（入力した文も消えます）': '¿Borrar el borrador? (También se borrará el texto escrito)', '消す': 'Borrar', '太字': 'Negrita', '取り消し線': 'Tachado', '黒': 'Negro', '赤': 'Rojo', '青': 'Azul', '緑': 'Verde', '小さい字': 'Letra pequeña', 'ふつうの字': 'Letra normal', '大きい字': 'Letra grande', 'とても大きい字': 'Letra muy grande', '飾りを消す': 'Quitar formato', '選んだ所の飾りを消す': 'Quitar el formato de lo seleccionado', '文字の飾り': 'Formato de texto', '小': 'Peq', '中': 'Normal', '大': 'Grande', '特大': 'Muy grande', 'フード注文': 'Campana', 'ダンパー': 'Compuerta (damper)', '内張チャンバー・ボックス': 'Cámara / caja con forro',
  'PDF・写真を添付': 'Adjuntar PDF o fotos', '厨房フードの寸法を入力': 'Medidas de la campana de cocina', 'テンプレートから入力': 'Ingresar desde plantilla',
  '今は使えません': 'No disponible por ahora', '閉じる': 'Cerrar', '担当者': 'Personal asignado', '担当を追加': 'Agregar personal', '追加できる人はいません。': 'No hay personas para agregar.', 'この現場の担当者はいません。「担当を追加」から付けてください。': 'No hay personal asignado. Use "Agregar personal".', 'その他ルール': 'Otras reglas', '工事着手': 'Inicio de obra', '工事完成': 'Fin de obra', '工事概要': 'Descripción de la obra', 'コピー': 'Copiar', 'コピーしました': 'Copiado', 'コピーできません': 'No se pudo copiar', '緊急連絡先': 'Contacto de emergencia', '緊急連絡先 ▼': 'Contacto de emergencia ▼', '緊急連絡先 ▲': 'Contacto de emergencia ▲', '緊急連絡先の登録がありません。': 'No hay contacto de emergencia registrado.', '（氏名なし）': '(sin nombre)', '（電話番号なし）': '(sin teléfono)', '携帯': 'Celular', 'マスター': 'Maestro', '新規現場追加者': 'Puede crear obras', '60歳以上': '60 años o más', '給与管理': 'Nómina', '請求管理': 'Facturación', '（空欄：EXDとして扱う）': '(vacío: se trata como EXD)', 'この期間の日報': 'Registros de este período', '（申請中）': '(solicitado)', '（承認済み）': '(aprobado)', '（却下）': '(rechazado)',
  '申請中': 'Solicitado', '承認済み': 'Aprobado', 'ここから未読': 'No leídos desde aquí', '@あなた': '@usted', '日報を開く': 'Abrir registro diario'
});
/* ---------- 2026-11-15 フォルダ名の変更・ファイルを落として追加・EXD案件担当者の選び方 ---------- */
Object.assign(I18N_ES, {
  'フォルダ名の変更': 'Cambiar nombre de carpeta', '名前変更': 'Renombrar', '追加': 'Agregar', '移動': 'Mover',
  '新しいフォルダ名を入力してください:': 'Escriba el nuevo nombre de la carpeta:',
  '名前を変えるフォルダにチェックを入れてください。': 'Marque la carpeta que quiere renombrar.',
  '名前を変えるフォルダは、1つだけチェックを入れてください。': 'Marque solo una carpeta para renombrar.',
  '資料をここにドラッグ＆ドロップしてください': 'Arrastre y suelte documentos aquí', '写真をここにドラッグ＆ドロップしてください': 'Arrastre y suelte fotos aquí',
  '資料がありません。上から追加してください。': 'No hay documentos. Agréguelos desde arriba.', '写真がありません。上から追加してください。': 'No hay fotos. Agréguelas desde arriba.',
  '読み込み中...': 'Cargando...',
  '報告を開く': 'Abrir informe', '写真を開く': 'Abrir fotos', '資料を開く': 'Abrir documentos', '注意事項を開く': 'Abrir precauciones', 'コメントを開く': 'Abrir comentarios',
  'この報告は削除されています。': 'Este informe fue eliminado.', 'この写真は削除されています。': 'Esta foto fue eliminada.', 'この資料は削除されています。': 'Este documento fue eliminado.',
  '印刷': 'Imprimir', 'ページ一覧': 'Páginas', '↻ このページ': '↻ Esta página', '↻ 全ページ': '↻ Todas', '↻ 回転': '↻ Girar',
  '印刷の準備ができませんでした。': 'No se pudo preparar la impresión.', 'そのページはまだ読み込み中です。少し待ってから押してください。': 'Esa página aún se está cargando. Espere un momento.',
  '画面・言葉': 'Pantalla e idioma', 'マスターの設定': 'Ajustes del administrador', '使い方の説明書': 'Manual de uso', '新しい版にする': 'Actualizar la app', 'ログアウトしますか？': '¿Desea cerrar sesión?', '🛠 不具合の報告（マスター）': '🛠 Reportes de fallos (administrador)',
  '更新のお知らせ': 'Novedades', '更新履歴': 'Historial de actualizaciones', '更新履歴を見る': 'Ver historial de actualizaciones',
  '気温': 'Temperatura', '湿度': 'Humedad', '地点': 'Lugar', '気温と湿度': 'Temperatura y humedad', '最高気温': 'Temp. máxima', '最低気温': 'Temp. mínima',
  '左の目盛りは血圧・脈拍、右の目盛りは気温（℃）と湿度（%）です。': 'La escala izquierda es presión y pulso; la derecha, temperatura (℃) y humedad (%).',
  '白い点は当日の値です。最高気温は予報で、次の日の朝に実際の値に入れ替わります。': 'Los puntos blancos son del día actual. La máxima es un pronóstico y a la mañana siguiente se cambia por el valor real.',
  '出典：気象庁（自宅の近くの観測所）': 'Fuente: Agencia Meteorológica de Japón (estación cercana a su casa)',
  '📖 使い方の説明書': '📖 Manual de uso', '社員用の説明書を開く': 'Abrir el manual para empleados', '協力業者用の説明書を開く': 'Abrir el manual para empresas colaboradoras', '分からないときは、ここから説明書を開いてください。言葉で探すこともできます。': 'Si tiene dudas, abra el manual desde aquí. También puede buscar por palabras.',
  'ファイル': 'Archivo', 'ページ': 'Página', '✕ 閉じる': '✕ Cerrar',
  '返信': 'Responder', 'コメント（報告・写真・資料）': 'Comentarios (informes, fotos, documentos)', '鳴らさない時間': 'Horario sin sonido', '鳴らさない時間帯を使う': 'Usar horario sin sonido',
  '選んだ曜日の、この時間は鳴らしません。夜をまたぐとき（20:00〜7:00 など）は、始まりの曜日で決まります。': 'En los días elegidos no sonará en este horario. Si cruza la medianoche (20:00–7:00, etc.), cuenta el día de inicio.',
  '日曜・祝日・会社の休みの日は一日中鳴らさない': 'No sonar en domingos, festivos ni días libres de la empresa',
  '鳴らさない時間・休みの日でも、体調の知らせ（要確認・作業不可など）は届きます。お知らせの一覧には全部出ます。': 'Aun en horario sin sonido o días libres, los avisos de salud llegan. Todos aparecen en la lista de avisos.',
  '鳴らさない曜日を1つ以上選んでください。': 'Elija al menos un día.',
  '鳴らさない時間でも、お知らせの一覧には全部出ます。': 'Aun en horario sin sonido, todos aparecen en la lista de avisos.',
  '⚠️ 体調の知らせ（要確認・作業不可・体調へのコメント）は、下の設定に関係なく必ず届きます。全体をオフにしても、鳴らさない時間でも届きます。': '⚠️ Los avisos de salud (revisar, no apto para trabajar, comentarios de salud) llegan siempre, sin importar la configuración de abajo, incluso con avisos desactivados o en horario sin sonido.',
  'オフにした内容・現場は端末に通知しません（お知らせ一覧には表示されます）。自分が行った操作は通知されません。@で指定されたコメント・自分のコメントへのレス・体調の知らせは、この設定に関係なく届きます。': 'No se avisará de los contenidos y obras desactivados (sí aparecen en la lista). No se avisa de sus propias acciones. Los comentarios con @, las respuestas a sus comentarios y los avisos de salud llegan siempre.',
  '全部通知する': 'Avisar de todo', 'オンのときは下の内容が全部届きます。オフにすると、1つずつ選べます。': 'Encendido: llegan todos los avisos de abajo. Apagado: puede elegir uno por uno.',
  '追加・編集': 'Agregar/editar', '現場情報': 'Datos de la obra', 'コメントの列は、ほかの人が出した報告・写真・資料へのコメントです。': 'La columna Comentarios es para comentarios en informes, fotos y documentos subidos por otros.',
  '必ず届くもの（オフにできません）': 'Siempre llegan (no se pueden desactivar)', '自分を「@」で指定したコメント': 'Comentarios que le mencionan con @', '自分のコメントへのレス': 'Respuestas a sus comentarios', '自分が出した報告・写真・資料へのコメント': 'Comentarios en sus informes, fotos y documentos', '体調の知らせ': 'Avisos de salud',
  'オフにした内容・現場は端末に通知しません（お知らせ一覧には表示されます）。自分が行った操作は通知されません。「必ず届くもの」は、現場をオフにしても届きます。': 'No se avisará de los contenidos y obras desactivados (sí aparecen en la lista). No se avisa de sus propias acciones. «Siempre llegan» llega aunque la obra esté desactivada.',
  'やめる': 'Cancelar', '移動先を選ぶ': 'Elegir destino', '名前を変える': 'Cambiar nombre', '削除する': 'Eliminar',
  '移動するフォルダにチェックを入れて、「移動先を選ぶ」を押してください。': 'Marque las carpetas a mover y pulse «Elegir destino».',
  '名前を変えるフォルダを1つチェックして、「名前を変える」を押してください。': 'Marque una carpeta y pulse «Cambiar nombre».',
  '印刷の準備ができました。次に出る画面で「プリント」を選んでください。': 'Listo para imprimir. En la siguiente pantalla elija «Imprimir».', '印刷へ進む': 'Ir a imprimir',
  'この端末では印刷の画面を出せません。「保存」から開いて印刷してください。': 'Este equipo no puede mostrar la impresión. Abra con «Guardar» e imprima desde allí.', '印刷の画面を出せませんでした。「保存」から開いて印刷してください。': 'No se pudo mostrar la impresión. Abra con «Guardar» e imprima desde allí.',
  '📄 複製': '📄 Duplicar', '複製する': 'Duplicar',
  '写真・資料の添付': 'Adjuntar fotos y documentos', '写真や資料（PDF など）をここにドラッグ＆ドロップしてください（いくつでも）': 'Arrastre y suelte aquí fotos o documentos (PDF, etc.), los que quiera', '📎 ファイルを選択する': '📎 Elegir archivos', '📎 写真・資料を選ぶ': '📎 Elegir fotos o documentos',
  '写真は「写真」タブ、それ以外は「資料」タブに入ります（写真20枚・資料10件まで）': 'Las fotos van a la pestaña «Fotos» y lo demás a «Documentos» (hasta 20 fotos y 10 documentos)', '写真の保存先フォルダ': 'Carpeta para las fotos', '資料の保存先フォルダ': 'Carpeta para los documentos',
  '＋ 新しいフォルダを作る（名前は下の欄で変えられます）': '+ Crear carpeta nueva (puede cambiar el nombre abajo)', '新しいフォルダの名前': 'Nombre de la carpeta nueva',
  // 会社情報（Other の人。2026-11-17）
  '🏢 会社情報の登録': '🏢 Registro de la empresa', '🏢 会社情報（注文書の右上に出ます）': '🏢 Datos de la empresa (salen arriba a la derecha del pedido)', '🏢 この人の会社情報を見る・直す': '🏢 Ver o corregir la empresa de esta persona',
  '注文書の右上に出る会社の情報です。登録してある内容を読み込みました。違う所があれば直してください。': 'Son los datos de la empresa que salen arriba a la derecha del pedido. Se cargó lo registrado; corrija lo que no esté bien.',
  '注文書の右上に出る会社の情報です。入れて「登録する」を押してください。': 'Son los datos de la empresa que salen arriba a la derecha del pedido. Complételos y toque «Registrar».',
  '注文書の右上に出る会社の情報です。': 'Son los datos de la empresa que salen arriba a la derecha del pedido.',
  '会社名': 'Nombre de la empresa', '代表者の役職': 'Cargo del representante', '代表者の名前': 'Nombre del representante', '現場代理人': 'Responsable de obra', '郵便番号': 'Código postal', '住所': 'Dirección',
  'ロゴ（なくてもかまいません）': 'Logotipo (opcional)', 'ロゴの画像を選ぶ': 'Elegir imagen del logotipo', 'ロゴを外す': 'Quitar logotipo', 'ロゴなし': 'Sin logotipo', 'ロゴが無いときは、注文書にロゴを出しません。': 'Si no hay logotipo, no sale en el pedido.',
  '登録すると、会社名（「株式会社」などを省いた名前）のグループに入ります。': 'Al registrar, entrará en el grupo con el nombre de la empresa (sin «株式会社» etc.).',
  '登録する': 'Registrar', 'あとで': 'Más tarde', '会社情報を保存する': 'Guardar datos de la empresa', '保存しています…': 'Guardando…', '読み込んでいます…': 'Cargando…',
  'または': 'o', 'ファイルを選択する': 'Elegir archivo',
  'ここにファイルをドラッグ＆ドロップしても追加できます': 'También puede arrastrar y soltar un archivo aquí', 'ここに画像をドラッグ＆ドロップしても追加できます': 'También puede arrastrar y soltar una imagen aquí',
  '入れる先：まだ選んでいません（下のフォルダを押して選びます。選ばずに落としたときは、保存先を聞きます）': 'Destino: sin elegir (toque una carpeta abajo; si suelta sin elegir, se le preguntará)',
  '未設定': 'Sin definir', '担当に入っているEXD社員から選びます（読み込み中）': 'Elija entre el personal EXD asignado (cargando)',
  '担当に入っているEXD社員から選びます。選ぶと携帯番号が連絡先に入ります。': 'Elija entre el personal EXD asignado. Su celular se llena solo.',
  '担当に入っているEXD社員がいません。先に「担当」タブで付けてください。': 'No hay personal EXD asignado. Agréguelo primero en la pestaña "Personal".',
  '担当者を読み込めませんでした（電波がないか、権限がありません）。': 'No se pudo cargar el personal (sin señal o sin permiso).',
  'フォルダ名を変えられるのは、マスター・現場管理者、または自分が作ったフォルダだけです。': 'Solo el maestro, el encargado de obra o quien creó la carpeta puede cambiar su nombre.'
});
/* ---------- 2026-12-11 練習用現場 ---------- */
Object.assign(I18N_ES, {
  '🧪 練習用': '🧪 Práctica',
  '練習用現場です。自由に試してください。通知はだれにも届きません。毎朝4時ごろ、最初の状態に戻ります。': 'Esta es la obra de práctica. Pruebe con libertad. No se envía ningún aviso a nadie. Cada mañana hacia las 4:00 vuelve a su estado inicial.',
  '練習用現場なので、通知はだれにも送っていません': 'Como es la obra de práctica, no se envió ningún aviso',
  '本番の現場なら、次の人にお知らせが届きます。': 'En una obra real, el aviso llegaría a estas personas:',
  '種類：': 'Tipo:', 'お知らせ': 'Aviso',
  '・この現場の担当者全員（現場管理者・一般作業員）': '・Todo el personal asignado a esta obra (encargados y trabajadores)',
  '・@で指定した人（設定に関係なく必ず届く）：': '・Personas mencionadas con @ (siempre les llega, sin importar su configuración): ',
  '・コメントした先を載せた人（設定に関係なく必ず届く）：': '・Quien subió lo que usted comentó (siempre le llega, sin importar su configuración): ',
  '・前にここへコメントした人（設定に関係なく必ず届く）：': '・Quienes comentaron aquí antes (siempre les llega, sin importar su configuración): ',
  'あなた自身には届きません。音の出る通知は、各自の設定（種類・現場・鳴らさない時間）で止めている人には鳴りません。': 'A usted no le llega. La notificación con sonido no suena a quienes la desactivaron en su configuración (tipo, obra u horario sin sonido).',
  '練習用現場は消せません': 'La obra de práctica no se puede eliminar',
  '本番の現場なら、「削除」を押すと現場が一覧から消え、写真・資料・報告などはドライブへ移して保管されます。': 'En una obra real, al pulsar «Eliminar» la obra desaparece de la lista y las fotos, documentos, informes, etc. se guardan en Drive.',
  '同時に、担当者全員に「現場を削除しました」のお知らせが届きます。': 'Al mismo tiempo, todo el personal asignado recibe el aviso «Se eliminó la obra».',
  '練習用現場なので、機械の一覧には登録していません': 'Como es la obra de práctica, no se registró en la lista de máquinas',
  '本番の現場なら、「一覧に登録」にチェックした機械が持込機械の一覧に足され、次からは選ぶだけで入れられます。': 'En una obra real, las máquinas marcadas con «Registrar en la lista» se agregan a la lista de máquinas y la próxima vez basta con elegirlas.',
  '練習用現場なので、緊急連絡先は出しません': 'Como es la obra de práctica, no se muestra el contacto de emergencia',
  '本番の現場なら、担当者の緊急連絡先（氏名・電話番号）を見られるのは次の人だけです。': 'En una obra real, el contacto de emergencia (nombre y teléfono) del personal asignado solo lo pueden ver:',
  '・この現場の現場管理者': '・Los encargados de esta obra',
  '・マスター': '・Los maestros',
  '一般作業員と、この現場の担当でない人には出ません。': 'No se muestra a los trabajadores ni a quienes no están asignados a esta obra.',
  '練習用現場なので、ダクト仕様の一覧には保存していません': 'Como es la obra de práctica, no se guardó en la lista de especificaciones de ducto',
  '本番の現場なら、この仕様が「ダクト仕様」の一覧に保存され、ほかの現場の注文でも選べるようになります。': 'En una obra real, esta especificación se guarda en la lista «Especificaciones de ducto» y se puede elegir también en los pedidos de otras obras.',
  '練習用現場の担当は見るだけです。全員が現場管理者として入っています（新しく登録した人は、次の朝4時ごろに入ります）。': 'En la obra de práctica, el personal asignado solo se puede ver. Todos están como encargados (quien se registre nuevo entra a la mañana siguiente hacia las 4:00).'
});
I18N_ES_RE.unshift([/^入れる先：「(.+)」（下のフォルダを押すと変わります。フォルダの名前の上に落とすと、そのフォルダに入ります）$/, 'Destino: "$1" (toque otra carpeta para cambiar; si suelta sobre el nombre de una carpeta, se guarda allí)']);
I18N_ES_RE.unshift([/^次のものは追加できませんでした（フォルダは、中のファイルを選んで落としてください）：\n([\s\S]*)$/, 'No se pudo agregar (para carpetas, suelte los archivos de adentro):\n$1']);
I18N_ES_RE.unshift([/^削除するフォルダにチェックを入れて、「削除する」を押してください。中の(写真|資料)もいっしょに削除されます。$/, 'Marque las carpetas a eliminar y pulse «Eliminar». También se eliminará su contenido.']);
I18N_ES_RE.unshift([/^写真に入れられるのは画像だけです：\n([\s\S]*)$/, 'En Fotos solo se pueden agregar imágenes:\n$1']);
I18N_ES_RE.unshift(
  [/^未読 (\d+)$/, 'No leídos $1'],
  [/^(\d+)人$/, '$1'],
  [/^(\d{4})年(\d{1,2})月分（(.+)）$/, '$2/$1 ($3)'],
  [/^💬 コメント(.*)$/, function(m, r) { return '💬 Comentarios' + r.replace(/(\d+)件/, '$1').replace(/・未読(\d+)/, ' · $1 sin leer'); }],
  [/^💬(.*?) (\d+)件(?:・未読(\d+))?$/, function(m, r, n, u) { return '💬' + r + ' ' + n + (u ? ' · ' + u + ' sin leer' : ''); }],
  [/^時間外 ([\d.]+)時間$/, 'Horas extra $1 h'],
  [/^早退 ([\d.]+)時間$/, 'Faltan $1 h'],
  [/^まだ入力していない項目があります：(.+)$/, function(m, l) { return 'Faltan datos: ' + l.split('、').map(function(p) { var h = i18nLookup(p); return h == null ? p : h; }).join(', '); }],
  // 気温・湿度（2026-12-21）。地点の名前は日本語のまま «» で囲む
  [/^(?:最高|最低) -?[\d.]+℃.*$/, function(m) { return m.replace(/最高 /g, 'Máx. ').replace(/最低 /g, 'Mín. ').replace(/（予報）/g, ' (pronóstico)').replace(/（(\d{1,2}:\d{2})まで）/g, ' (hasta las $1)'); }],
  [/^(平均 )?(\d+)%(?:（(\d{1,2}:\d{2})）)?$/, function(m, a, n, h) { return (a ? 'Promedio ' : '') + n + ' %' + (h ? ' (' + h + ')' : ''); }],
  [/^(.+?)(?:・最高の予報は(.+?))?（出典：気象庁）$/, function(m, a, b) { return '«' + a + '»' + (b ? ' · pronóstico de máx.: «' + b + '»' : '') + ' (fuente: Agencia Meteorológica de Japón)'; }],
  [/^(\d{1,2}:\d{2}) 測定 · 血圧 (\d+\/\d+)(?: · 脈拍 (\d+))?$/, function(m, a, b, c) { return a + ' · Presión ' + b + (c ? ' · Pulso ' + c : ''); }],
  [/^記録 (\d+)日分　最新：(\d+\/\d+)(?: · 脈拍 (\d+))?$/, function(m, a, b, c) { return a + ' días registrados · Último: ' + b + (c ? ' · Pulso ' + c : ''); }]
);

/* ---------- 2026-12-14 日本語のまま残っていた文をまとめて足した（体調の結果・持病・報告の下書き・添付・電波なし・日付など）。マスターだけが使う画面は足していない ---------- */
Object.assign(I18N_ES, {
  // ログイン・共通
  '自分': 'Yo', '開く': 'Abrir', '選ぶ': 'Elegir', 'クリア': 'Borrar', '外す': 'Quitar', '向き': 'Orientación', 'ほかの人': 'Otra persona', 'そのほか': 'Otros',
  '送信できませんでした': 'No se pudo enviar', '読み込めませんでした': 'No se pudo cargar', '失敗しました。': 'Hubo un error.', '電波がないため読み込めませんでした。': 'No se pudo cargar porque no hay señal.',
  '変換の部品を読み込めませんでした（電波を確かめてください）': 'No se pudo cargar el conversor (revise la señal)',
  // 会社情報
  'ロゴの画像が大きすぎます。小さい画像にしてください。': 'La imagen del logotipo es demasiado grande. Use una más pequeña.', 'この画像は読めませんでした（PNG か JPEG にしてください）。': 'No se pudo leer esta imagen (use PNG o JPEG).',
  'ロゴの画像（PNG・JPEG）をここにドラッグ＆ドロップしてください': 'Arrastre y suelte aquí la imagen del logotipo (PNG o JPEG)', '会社名を入れてください。': 'Escriba el nombre de la empresa.', '会社情報を保存しました。': 'Se guardaron los datos de la empresa.',
  '例: 株式会社〇〇': 'Ej.: 株式会社〇〇', '例: 代表取締役': 'Ej.: 代表取締役', '例: 兵庫県尼崎市〇〇町1-2-3': 'Ej.: 兵庫県尼崎市〇〇町1-2-3',
  // 現場詳細・現場情報編集
  '元請': 'Contratista principal', '所長': 'Jefe de obra', '代理人': 'Representante', '登録済:': 'Registrada:', '📷 写真を選択する': '📷 Elegir foto',
  '🏢 正式現場名称・元請と協力会社': '🏢 Nombre oficial de la obra, contratista principal y subcontratistas', '正式現場名称': 'Nombre oficial de la obra', '元請・協力会社': 'Contratista principal y subcontratistas',
  '安全書類の届の現場名に入ります。': 'Sale como nombre de la obra en los avisos de seguridad.', '届の宛先（所長・一次企業・すぐ上の会社）に入ります。': 'Sale como destinatario en los avisos (jefe de obra, primera subcontratista y la empresa inmediatamente superior).',
  'マスター・新規現場追加者だけが直せます。': 'Solo pueden corregirlo el maestro y quienes agregan obras.', '（見るだけ）': '(solo ver)', '元請の会社名': 'Nombre del contratista principal', '✕ この行を消す': '✕ Borrar esta línea',
  'キャンセルして戻る': 'Cancelar y volver', '（担当に入っていません）': '(no está asignado a la obra)',
  '例: （仮称）DPL大阪南港Ⅰ新築工事': 'Ej.: （仮称）DPL大阪南港Ⅰ新築工事', '例: DPL大阪南港1新築工事': 'Ej.: DPL大阪南港1新築工事', '例: 大阪府大阪市住之江区...': 'Ej.: 大阪府大阪市住之江区...',
  '写真を圧縮しています。少し待ってからもう一度押してください。': 'Se está comprimiendo la foto. Espere un momento y toque de nuevo.', '現場名を入れてください。': 'Escriba el nombre de la obra.', '同じ名前の現場があります。': 'Ya hay una obra con el mismo nombre.', '保存しています...': 'Guardando...',
  // 報告・写真・資料
  '報告内容を入力してください。': 'Escriba el contenido del informe.', 'この報告を削除します。よろしいですか？': 'Se eliminará este informe. ¿Continuar?', '添付はまだ届いていません。': 'El archivo adjunto aún no ha llegado.',
  '移動するフォルダにチェックを入れてください。': 'Marque la carpeta que quiere mover.', '自分の中には移動できません。': 'No se puede mover una carpeta dentro de sí misma.', '削除するフォルダにチェックを入れてください。': 'Marque la carpeta que quiere eliminar.',
  '新しいフォルダの名前を入れてください。': 'Escriba el nombre de la carpeta nueva.', '保存先のフォルダが見つかりません。選び直してください。': 'No se encuentra la carpeta de destino. Elíjala de nuevo.',
  'この写真は見つかりません。': 'No se encuentra esta foto.', 'この写真は読み込めません（前のテスト用の写真です）。': 'No se puede cargar esta foto (es una foto de prueba anterior).', 'このPDFは見つかりません。': 'No se encuentra este PDF.', 'このPDFは読み込めません。': 'No se puede cargar este PDF.',
  // 注文・書類の保存
  'PDFの保存は、電波のある所で行ってください。入力した内容は保存されています。': 'Guarde el PDF donde haya señal. Lo que escribió está guardado.', 'PDFの保存は、電波のある所で行ってください。': 'Guarde el PDF donde haya señal.',
  '届は、電波のある所で作ってください。': 'Haga el aviso donde haya señal.', '届を作れるのは、この現場の現場管理者とマスターです。': 'Solo el encargado de esta obra y el maestro pueden hacer los avisos.', '会社名なし': 'Sin nombre de empresa',
  // 日報
  '前の期間': 'Período anterior', '次の期間': 'Período siguiente', '日報を書く人がいません。': 'No hay personas que escriban el registro diario.',
  'ポータルで入れられる日報は1年前の期間までです。': 'En el portal se puede registrar hasta el período de hace un año.', 'ポータルで見られる日報は前の期間までです。': 'En el portal se puede ver hasta el período anterior.',
  '退勤が出勤より前になっています（夜間作業のときは「夜間作業」にチェックしてください）。': 'La salida es anterior a la entrada (si fue trabajo nocturno, marque «Trabajo nocturno»).',
  // 体調：結果
  '原則不可': 'En principio, no trabajar', '一部作業不可': 'No hacer algunos trabajos',
  '職長（現場の責任者）に伝えてください。下の表で、できる作業・できない作業を確かめてください。': 'Avise a su jefe de cuadrilla (responsable en la obra). Revise en la tabla de abajo qué trabajos puede hacer y cuáles no.',
  '職長（現場の責任者）に伝えてください。下の表の「できない作業」はしないでください。早めに医療機関を受診してください。': 'Avise a su jefe de cuadrilla (responsable en la obra). No haga los «Trabajos que no puede hacer» de la tabla de abajo. Vaya al médico pronto.',
  '今日の体調は問題ありません。下の表の作業の決まりを守って、安全に作業しましょう。': 'Hoy su salud está bien. Siga las reglas de trabajo de la tabla de abajo y trabaje con seguridad.',
  'できない作業': 'Trabajos que no puede hacer', '医師の意見書がないとできない作業': 'Trabajos que no puede hacer sin un informe del médico', '気をつければできる作業': 'Trabajos que puede hacer con cuidado', '工夫すればできる作業': 'Trabajos que puede hacer con adaptaciones',
  '医師が「働いてよい」と書いた意見書があり、その内容に合わせた配慮ができるときだけできます': 'Solo si tiene un informe del médico que diga que puede trabajar y se pueden tomar las medidas que indica', '一人で作業しない。職長が見回り・様子見を多くする': 'No trabaje solo. El jefe de cuadrilla pasará a verlo más a menudo',
  '症状を悪くしないように、作業のやり方や量を工夫する': 'Adapte la forma y la cantidad de trabajo para no empeorar los síntomas', '○ そのほかの作業はできます': '○ Puede hacer los demás trabajos',
  '高所作業': 'Trabajo en altura', '車両系作業': 'Trabajo con maquinaria', '暑い場所': 'Lugares calurosos', '重量物運搬': 'Cargar objetos pesados', '自動車運転': 'Conducir vehículos', 'そのほかの危ない作業': 'Otros trabajos peligrosos', '残業': 'Horas extra', 'うるさい場所': 'Lugares ruidosos',
  '持病などで、できない作業がある': 'Por enfermedad u otra causa, hay trabajos que no puede hacer', '持病などで、医師の意見書が要る作業がある': 'Por enfermedad u otra causa, hay trabajos que necesitan un informe del médico',
  // 体調：持病など
  '既往症・治療中の病気など（あてはまるものを全部）': 'Enfermedades que tuvo o que está tratando (marque todas)', '既往症・治療中の病気など': 'Enfermedades que tuvo o que está tratando', '既往症・治療中の病気': 'Enfermedades que tuvo o que está tratando', '既往症など': 'Enfermedades',
  '前の記録のチェックが最初から入っています。変わったときだけ直してください。': 'Ya aparece marcado lo de su registro anterior. Corríjalo solo si algo cambió.', '65歳以上は、人の管理の設定から自動で入ります。': '«65 años o más» se marca solo, según los datos registrados.',
  '糖尿病': 'Diabetes', '糖尿病（血糖値300以上 または HbA1c 10.0以上）': 'Diabetes (glucosa 300 o más, o HbA1c 10.0 o más)', '糖尿病（血糖値126以上 または HbA1c 6.5以上で、治療していない）': 'Diabetes sin tratamiento (glucosa 126 o más, o HbA1c 6.5 o más)',
  '貧血': 'Anemia', '貧血（血色素量 10.0未満・男性）': 'Anemia (hemoglobina menos de 10.0, hombres)', '貧血（血色素量 8.0未満）': 'Anemia (hemoglobina menos de 8.0)',
  '心臓': 'Corazón', '心臓の病気（狭心症・心筋梗塞のあと・弁膜症・ICD装着後など）': 'Enfermedad del corazón (angina de pecho, después de un infarto, enfermedad de las válvulas, con desfibrilador implantado (ICD), etc.)',
  '脳・神経': 'Cerebro y nervios', '脳・神経の病気（てんかん・脳出血・脳梗塞のあとのまひなど）': 'Enfermedad del cerebro o los nervios (epilepsia, parálisis después de una hemorragia o un infarto cerebral, etc.)',
  '腎臓': 'Riñón', '腎臓の病気（クレアチニン1.5以上・eGFR40以下・慢性腎不全）': 'Enfermedad del riñón (creatinina 1.5 o más, eGFR 40 o menos, insuficiencia renal crónica)',
  '視力': 'Vista', '目（眼鏡・コンタクトをかけても、両目とも0.3以下）': 'Vista (0.3 o menos en ambos ojos, aun con gafas o lentes de contacto)',
  '耳': 'Oído', '耳の病気（聴力の異常・難聴・メニエール病・前庭神経炎など）': 'Enfermedad del oído (problemas de audición, sordera, enfermedad de Ménière, neuritis vestibular, etc.)',
  '薬': 'Medicinas', '飲んでいる薬（降圧剤・インスリン・解熱鎮痛剤・向精神薬など）': 'Medicinas que toma (para la presión, insulina, para la fiebre o el dolor, psicotrópicas, etc.)', '薬のことは主治医に確認してください。': 'Sobre sus medicinas, consulte a su médico.',
  '腰痛': 'Dolor de espalda baja', '肥満': 'Obesidad', '肥満（BMI 30以上くらい）': 'Obesidad (IMC de 30 o más, aproximadamente)',
  '熱中症': 'Golpe de calor', '熱中症になったことがある・医師から熱中症に注意するよう言われている': 'Ha tenido un golpe de calor, o su médico le dijo que tenga cuidado con los golpes de calor',
  '意識障害': 'Pérdida del conocimiento', '病気で気を失ったことがある・体が急に動かなくなったことがある・強い眠気（睡眠時無呼吸など）・アルコール依存症など': 'Se ha desmayado por una enfermedad, se ha quedado de repente sin poder moverse, tiene sueño muy fuerte (apnea del sueño, etc.), alcoholismo, etc.',
  '免許停止': 'Licencia suspendida', '上のような病気で、運転免許の取り消し・停止を受けている': 'Por una enfermedad como las de arriba, le retiraron o suspendieron la licencia de conducir',
  '高所が不安': 'Inseguridad en altura', '高所作業が不安': 'Le da inseguridad trabajar en altura', '65歳以上': '65 años o más',
  '血圧と脈拍のグラフ': 'Gráfica de presión y pulso', '点を押すと、その日の数字が出ます。': 'Toque un punto para ver los datos de ese día.',
  // 不具合の報告
  '例：注文書の数が1つ少なく出ます': 'Ej.: en el pedido sale una unidad menos', '報告者：': 'Quién informa: ', '画面：': 'Pantalla: ', '写しています': 'Capturando', '画面を写せませんでした。': 'No se pudo capturar la pantalla.',
  '画面を写せませんでした。スマホやパソコンで撮った画面の写真を選べます。': 'No se pudo capturar la pantalla. Puede elegir una foto de la pantalla hecha con el teléfono o la computadora.',
  '写真（画像）を入れてください。': 'Ponga una foto (imagen).', 'この写真は読み込めませんでした。': 'No se pudo cargar esta foto.', 'パソコンは、写真をこの窓に落としても入ります。': 'En la computadora también puede soltar la foto en esta ventana.'
});
(function() {
  var L = function(s) { var h = i18nLookup(s); return h == null ? s : h; }, K = function(k) { return k === '写真' ? 'fotos' : 'documentos'; };
  var MD = function(m, a, b, d) { return b + '/' + a + (d ? ' (' + I18N_DOW[d] + ')' : ''); };
  // 体調の1行（12月14日(月) 6:10 測定 · 血圧 146/88 · 脈拍 68 · 血圧が高め（146/88））は「 · 」で分けて訳す
  var H = function(s) { var e = / ·$/.test(s) ? ' ·' : ''; return (e ? s.slice(0, -2) : s).split(' · ').map(function(p) { return p.replace(/^(\d{1,2})月(\d{1,2})日\(([日月火水木金土])\)(?= \d)/, MD).replace(/(\d{1,2}:\d{2}) 測定$/, '$1').replace(/^血圧 (?=\d)/, 'Presión ').replace(/^脈拍 (?=\d)/, 'Pulso '); }).map(L).join(' · ') + e; };
  I18N_ES_RE.unshift(
    [/^(.+) あてに、パスワードを決めるメールを送りました。$/, 'Se envió un correo a $1 para definir la contraseña.'],
    [/^(?:\d{1,2}月\d{1,2}日\([日月火水木金土]\) )?\d{1,2}:\d{2} 測定(?: ·[\s\S]*)?$/, H],
    [/^(\d{4})年(\d{1,2})月(\d{1,2})日\(([日月火水木金土])\)$/, function(m, y, a, b, d) { return b + '/' + a + '/' + y + ' (' + I18N_DOW[d] + ')'; }],
    [/^(\d{4}\/\d{1,2}\/\d{1,2})（([日月火水木金土])）　血圧 (\S+)(?: · 脈拍 (\d+))?$/, function(m, d, w, b, p) { return d + ' (' + I18N_DOW[w] + ')　Presión ' + b + (p ? ' · Pulso ' + p : ''); }],
    [/^血圧が低め（(.+)）$/, 'Presión algo baja ($1)'],
    [/^理由：(.+)$/, function(m, s) { return 'Motivo: ' + (I18N_ES[s] || s.split('・').map(L).join(', ')).replace(/脳, 神経/, 'Cerebro y nervios'); }],
    [/^（(高さ2m以上・深さ2m以上の開口部のそば|重機・高所作業車・フォークリフト・クレーンなど|暑さ指数（WBGT）28以上|85dB以上)）$/, function(m, s) { return ' (' + ({ '高さ2m以上・深さ2m以上の開口部のそば': '2 m de altura o más, o junto a aberturas de 2 m de profundidad o más', '重機・高所作業車・フォークリフト・クレーンなど': 'maquinaria pesada, plataformas elevadoras, montacargas, grúas, etc.', '暑さ指数（WBGT）28以上': 'índice de calor WBGT de 28 o más', '85dB以上': '85 dB o más' })[s] + ')'; }],
    [/^✓ 確認済み：(.+)$/, '✓ Revisado: $1'],
    [/^下書きを保存しました（(.+)）。$/, 'Borrador guardado ($1). '],
    [/^下書き（(.+) 保存）が入っています。$/, 'Aparece el borrador guardado el $1. '],
    [/^📷 添付写真（(\d+)枚）$/, '📷 Fotos adjuntas ($1)'], [/^📷 添付写真を開く（(\d+)枚）$/, '📷 Abrir fotos adjuntas ($1)'], [/^📄 添付資料（(\d+)件）$/, '📄 Documentos adjuntos ($1)'],
    [/^編集済み (.+)$/, 'Editado $1'],
    [/^緊急連絡先 ([▲▼])$/, 'Contacto de emergencia $1'],
    [/^1つの報告に付けられるのは、写真20枚・資料10件までです。次のものは付けませんでした：\n([\s\S]*)$/, 'En un informe caben hasta 20 fotos y 10 documentos. Esto no se adjuntó:\n$1'],
    [/^＋ (写真|資料)を追加$/, function(m, k) { return '＋ Agregar ' + K(k); }],
    [/^「(.+)」内に作成するフォルダ名を入力してください:$/, 'Escriba el nombre de la carpeta nueva (dentro de «$1»):'],
    [/^選択中のフォルダを、中の(写真|資料)ごと削除します。よろしいですか？$/, function(m, k) { return 'Se eliminarán las carpetas elegidas con ' + (k === '写真' ? 'las fotos' : 'los documentos') + ' que tienen dentro. ¿Continuar?'; }],
    [/^(写真|資料)TOPには直接追加できません。保存先を選んでください$/, function(m, k) { return 'No se puede agregar directamente en la carpeta principal de ' + K(k) + '. Elija dónde guardar'; }],
    [/^(\d+)件を削除します。よろしいですか？$/, 'Se eliminarán $1. ¿Continuar?'],
    [/^1つ200MBを超えるファイルは追加できません：\n([\s\S]*)$/, 'No se pueden agregar archivos de más de 200 MB:\n$1'],
    [/^次のファイルは保存できませんでした（電波を確かめて、もう一度押してください）：\n([\s\S]*)$/, 'No se pudieron guardar estos archivos (revise la señal y toque de nuevo):\n$1'],
    [/^この(写真|資料|報告)は削除されています。$/, function(m, k) { return k === '報告' ? 'Este informe fue eliminado.' : k === '写真' ? 'Esta foto fue eliminada.' : 'Este documento fue eliminado.'; }],
    [/^外観・ルート図(\d)$/, 'Fachada / ruta $1'], [/^外観・ルート図(\d) なし$/, 'Sin fachada / ruta $1'], [/^外観・ルート図(\d)をここにドラッグ＆ドロップしてください（1枚）$/, 'Arrastre y suelte aquí la fachada / ruta $1 (una)'],
    [/^安全書類の届の現場名に入ります。マスター・新規現場追加者だけが直せます。$/, 'Sale como nombre de la obra en los avisos de seguridad. Solo pueden corregirlo el maestro y quienes agregan obras.'],
    [/^届の宛先（所長・一次企業・すぐ上の会社）に入ります。マスター・新規現場追加者だけが直せます。$/, 'Sale como destinatario en los avisos. Solo pueden corregirlo el maestro y quienes agregan obras.'],
    [/^(元請|\d+次)（見るだけ）$/, function(m, k) { return L(k) + ' (solo ver)'; }],
    [/^(\d+)次$/, 'Subcontratista de nivel $1'], [/^(\d+)次の会社名$/, 'Nombre de la subcontratista de nivel $1'], [/^＋ (\d+)次の会社を足す$/, '＋ Agregar subcontratista de nivel $1'], [/^＋ 元請の会社を足す$/, '＋ Agregar contratista principal'], [/^(所長|代理人)の名前$/, function(m, k) { return 'Nombre del ' + (k === '所長' ? 'jefe de obra' : 'representante'); }],
    [/^「(.+)」はこれから作ります。$/, function(m, k) { return '«' + L(k) + '» estará disponible próximamente.'; }],
    [/^「([\s\S]+)」に「(.+)」を保存しました。(?:\n前(?:回)?のPDF（(.+)）は削除しました。)?$/, function(m, f, n, o) { return 'Se guardó «' + n + '» en «' + f + '».' + (o ? '\nSe eliminó el PDF anterior (' + o + ').' : ''); }],
    [/^「([^」]+)」を保存しました。(?:\n前(?:回)?のPDF（(.+)）は削除しました。)?$/, function(m, n, o) { return 'Se guardó «' + n + '».' + (o ? '\nSe eliminó el PDF anterior (' + o + ').' : ''); }],
    [/^読み込めませんでした（(.+)）$/, 'No se pudo cargar ($1)'],
    [/^送れなかったもの：(\d+)件$/, 'No se pudieron enviar: $1'],
    [/^未送信（電波が戻ったら自動で送ります）：(.*?)(\d+)件$/, 'Sin enviar (se envía solo al volver la señal): $1$2'],
    [/^会社情報を登録しました。グループは「(.+)」になりました。$/, 'Se registraron los datos de la empresa. Su grupo es «$1».'],
    [/^(有給|午前有給|午後有給)の申請：(.+)$/, function(m, k, d) { return 'Solicitud de ' + String(L(k)).toLowerCase() + ': ' + d.replace(/\(([日月火水木金土])\)/, function(x, w) { return ' (' + I18N_DOW[w] + ')'; }); }],
    [/^日時：(.+)$/, 'Fecha: $1']
  );
})();

function i18nStart() {
  if (LANG === 'es') i18nHasEs = true;
  document.documentElement.lang = LANG;
  i18nApply(document.body);
  new MutationObserver(function(muts) {
    if (i18nBusy || (LANG === 'ja' && !i18nHasEs)) return;
    muts.forEach(function(m) {
      if (m.type === 'characterData') i18nApply(m.target);
      else if (m.type === 'attributes') { if (!(m.target.closest && m.target.closest(I18N_ATTR_SKIP_SEL))) { i18nBusy = true; try { i18nDoAttrs(m.target); } finally { i18nBusy = false; } } }
      else m.addedNodes.forEach(function(n) { i18nApply(n); });
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  updateLangButtons();
}
function updateLangButtons() {
  document.querySelectorAll('[data-lang-btn]').forEach(function(b) {
    b.classList.toggle('active', b.getAttribute('data-lang-btn') === LANG);
  });
}
/** 言語を変える。入力された文の表示は、次に画面を開いたときに変わる */
function setLang(lang) {
  lang = (lang === 'es') ? 'es' : 'ja';
  if (lang === 'es') i18nHasEs = true;
  LANG = lang;
  try { localStorage.setItem('portalLang', lang); } catch (e) {}
  document.documentElement.lang = lang;
  i18nApply(document.body);
  updateLangButtons();
}
/* ブラウザの確認の窓も訳す */
(function() {
  ['alert', 'confirm', 'prompt'].forEach(function(k) {
    var f = window[k];
    window[k] = function(m, d) { return f.call(window, T(String(m)), d); };
  });
})();
window.portalLang = function() { return LANG; };
/* ---------- 2026-12-29 出荷・納品の記録（荷札QR） ---------- */
Object.assign(I18N_ES, {
  "出荷・納品の記録": "Registro de envío y entrega", "注文書のQRで記録": "Registrar con el QR del pedido", "工場出荷": "Salida de fábrica", "現場納品": "Entrega en obra", "取付済み": "Instalado", "へこみ・傷等": "Abolladuras o daños",
  "工場出荷のとき": "Al salir de fábrica", "現場納品のとき": "Al entregar en obra", "まとめ": "Resumen", "{n}枚目": "Hoja {n}", "{n}枚目の部材": "Piezas de la hoja {n}", "前の版の紙": "Hoja de una versión anterior",
  "この紙のあとで注文書が直されています。数は今の注文書の数です。": "El pedido se corrigió después de esta hoja. Las cantidades son las actuales.", "この紙に、数える物はありません。": "En esta hoja no hay piezas para contar.", "今の注文書にはありません": "Ya no está en el pedido actual",
  "いつ見つけたか": "¿Cuándo lo encontró?", "へこみ・傷等がある物の数を入れてください。": "Escriba cuántas piezas tienen abolladuras o daños.", "「{w}」にする数です。違う所だけ直してください。": "Cantidad para marcar «{w}». Corrija solo lo que sea diferente.", "この紙の物は全部「{w}」になっています。": "Todo lo de esta hoja ya está en «{w}».",
  "全部選ぶ": "Elegir todo", "全部外す": "Quitar todo", "どんなへこみ・傷か": "¿Qué abolladura o daño?", "{n}{u} へこみ・傷等を残す": "Registrar daños: {n}", "{n}{u}を「{w}」にする": "Marcar {n} como «{w}»", "数を選んでください": "Elija la cantidad",
  "出荷": "Salida ", "納品": "Entrega ", "取付": "Inst. ", "全部で": "Total:", "残す": "Guardar", "書き直して残す": "Corregir y guardar", "消す": "Borrar", "取り消し：": "Cancelado: ",
  "どんなへこみ・傷かを書いてください。": "Escriba qué abolladura o daño es.", "現場納品がまだの物": "Falta entregar", "全部 現場納品されています": "Todo está entregado en obra", "うち {n}は工場出荷": "De esos, {n} ya salieron de fábrica", "押した記録": "Historial", "まだありません。": "Todavía no hay.",
  "注文書のQRを読むか、ここから選びます。印刷かPDFにした注文書が出ます。": "Lea el QR del pedido o elíjalo aquí. Aparecen los pedidos impresos o en PDF.", "まだありません。注文書を印刷するか、PDFにすると出ます。": "Todavía no hay. Aparecen al imprimir el pedido o crear el PDF.",
  "この注文書は開けません。この現場の担当ではないか、現場が終わっています。": "No se puede abrir este pedido. No está asignado a esta obra o la obra terminó.", "この注文書の記録が見つかりません。注文書をもう一度、印刷するかPDFにしてください。": "No se encontró el registro de este pedido. Imprímalo o cree el PDF otra vez.",
  "そのあとに別の記録が入ったので、まとめて取り消せません。部材の名前を押して、数を直してください。": "Después hubo otro registro y no se puede cancelar todo junto. Toque el nombre de la pieza y corrija la cantidad.",
  "「出荷・納品の記録」は、今は使わない設定になっています。": "El «Registro de envío y entrega» está desactivado por ahora.", "送れませんでした。": "No se pudo enviar.", "角ダクト": "Ducto rectangular", "丸ダクト": "Ducto redondo", "消耗品": "Consumibles", "添付": "Adjuntos", "フード": "Campana", "金物": "Herrajes"
});
